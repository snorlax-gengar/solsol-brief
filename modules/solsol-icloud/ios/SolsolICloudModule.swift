import ExpoModulesCore
import Foundation

internal final class ICloudUnavailableException: Exception, @unchecked Sendable {
  override var reason: String {
    "iCloud is not available for this app"
  }
}

internal final class ICloudTimeoutException: Exception, @unchecked Sendable {
  override var reason: String {
    "Timed out while waiting for iCloud"
  }
}

/**
 앱 전용 iCloud 컨테이너의 Documents 폴더에 있는 백업 파일을 읽고 쓴다.
 파일 앱에는 보이지 않는 폴더라 사용자가 실수로 지울 일이 적다.
 */
public class SolsolICloudModule: Module {
  public func definition() -> ModuleDefinition {
    Name("SolsolICloud")

    // available: 사용 가능 / noAccount: iCloud 로그인 안 됨 / unavailable: 이 앱의 iCloud Drive가 꺼짐
    AsyncFunction("getAccountStatus") { () -> String in
      if FileManager.default.ubiquityIdentityToken == nil {
        return "noAccount"
      }
      return SolsolICloudModule.documentsURL() == nil ? "unavailable" : "available"
    }

    // 파일이 iCloud에 있는지 메타데이터로 확인한 뒤 내려받아 읽는다.
    // 있는지 확인하지 못하면(시간 초과) 오류를 낸다. 이때 앱은 덮어쓰지 않는다.
    AsyncFunction("readFile") { (name: String, promise: Promise) in
      guard let docs = SolsolICloudModule.documentsURL() else {
        promise.reject(ICloudUnavailableException())
        return
      }
      let url = docs.appendingPathComponent(name)
      SolsolICloudModule.fileExistsInCloud(named: name) { exists in
        guard let exists else {
          promise.reject(ICloudTimeoutException())
          return
        }
        guard exists else {
          promise.resolve(["found": false])
          return
        }
        DispatchQueue.global(qos: .userInitiated).async {
          do {
            try SolsolICloudModule.downloadIfNeeded(url)
            let contents = try SolsolICloudModule.coordinatedRead(url)
            promise.resolve([
              "found": true,
              "contents": contents,
              "conflicts": SolsolICloudModule.readConflictVersions(url),
            ])
          } catch {
            promise.reject(error)
          }
        }
      }
    }

    AsyncFunction("writeFile") { (name: String, contents: String) throws in
      guard let docs = SolsolICloudModule.documentsURL() else {
        throw ICloudUnavailableException()
      }
      try FileManager.default.createDirectory(at: docs, withIntermediateDirectories: true)
      try SolsolICloudModule.coordinatedWrite(contents, to: docs.appendingPathComponent(name))
    }

    // 합친 내용을 쓴 뒤, 남아 있던 충돌 버전을 정리한다.
    AsyncFunction("resolveConflicts") { (name: String) in
      guard let docs = SolsolICloudModule.documentsURL() else {
        return
      }
      let url = docs.appendingPathComponent(name)
      for version in NSFileVersion.unresolvedConflictVersionsOfItem(at: url) ?? [] {
        version.isResolved = true
      }
      try? NSFileVersion.removeOtherVersionsOfItem(at: url)
    }

    // 업로드가 끝났는지, 저장 공간 부족으로 막혔는지 알려준다.
    AsyncFunction("getUploadStatus") { (name: String) -> [String: Any] in
      guard let docs = SolsolICloudModule.documentsURL() else {
        return ["uploaded": false, "error": "unavailable"]
      }
      let url = URL(fileURLWithPath: docs.appendingPathComponent(name).path)
      let values = try? url.resourceValues(forKeys: [
        .ubiquitousItemIsUploadedKey,
        .ubiquitousItemUploadingErrorKey,
      ])
      var result: [String: Any] = ["uploaded": values?.ubiquitousItemIsUploaded ?? false]
      if let error = values?.ubiquitousItemUploadingError {
        // iOS는 이 값을 NSError로 주므로 오류 영역과 숫자 코드로 비교한다.
        let isQuota = error.domain == NSCocoaErrorDomain
          && error.code == CocoaError.Code.ubiquitousFileNotUploadedDueToQuota.rawValue
        result["error"] = isQuota ? "quota" : "other"
      }
      return result
    }
  }

  // 메인 스레드가 아닌 곳에서 불러야 한다. 처음 부를 때 시간이 걸릴 수 있다.
  static func documentsURL() -> URL? {
    FileManager.default
      .url(forUbiquityContainerIdentifier: nil)?
      .appendingPathComponent("Documents", isDirectory: true)
  }

  // 실행 중인 검색이 해제되지 않도록 붙잡아 둔다. 메인 스레드에서만 다룬다.
  private static var runningQueries: [NSMetadataQuery] = []

  /// true: 있음, false: 없음, nil: 확인하지 못함
  static func fileExistsInCloud(named name: String, completion: @escaping (Bool?) -> Void) {
    DispatchQueue.main.async {
      let query = NSMetadataQuery()
      query.searchScopes = [NSMetadataQueryUbiquitousDocumentsScope]
      query.predicate = NSPredicate(format: "%K == %@", NSMetadataItemFSNameKey, name)

      var observer: NSObjectProtocol?
      var updateObserver: NSObjectProtocol?
      var isFinished = false
      let finish: (Bool?) -> Void = { result in
        guard !isFinished else { return }
        isFinished = true
        query.stop()
        if let observer {
          NotificationCenter.default.removeObserver(observer)
        }
        if let updateObserver {
          NotificationCenter.default.removeObserver(updateObserver)
        }
        runningQueries.removeAll { $0 === query }
        completion(result)
      }

      observer = NotificationCenter.default.addObserver(
        forName: .NSMetadataQueryDidFinishGathering,
        object: query,
        queue: .main
      ) { _ in
        if query.resultCount > 0 {
          finish(true)
          return
        }
        // 재설치 직후에는 iCloud 목록이 늦게 도착할 수 있어 잠시 더 기다린다.
        updateObserver = NotificationCenter.default.addObserver(
          forName: .NSMetadataQueryDidUpdate,
          object: query,
          queue: .main
        ) { _ in
          if query.resultCount > 0 {
            finish(true)
          }
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 6) {
          finish(query.resultCount > 0)
        }
      }

      runningQueries.append(query)
      if !query.start() {
        finish(nil)
        return
      }
      DispatchQueue.main.asyncAfter(deadline: .now() + 26) {
        finish(nil)
      }
    }
  }

  /// 기기에 최신본이 없으면 내려받고 끝날 때까지 기다린다(최대 30초).
  static func downloadIfNeeded(_ url: URL) throws {
    func isCurrent() -> Bool {
      // URL 인스턴스는 속성 값을 캐시하므로 매번 새로 만든다.
      let fresh = URL(fileURLWithPath: url.path)
      let status = try? fresh.resourceValues(forKeys: [.ubiquitousItemDownloadingStatusKey])
        .ubiquitousItemDownloadingStatus
      return status == .current
    }

    if isCurrent() {
      return
    }
    try FileManager.default.startDownloadingUbiquitousItem(at: url)
    for _ in 0..<120 {
      if isCurrent() {
        return
      }
      Thread.sleep(forTimeInterval: 0.25)
    }
    throw ICloudTimeoutException()
  }

  /// 두 기기에서 동시에 바뀌어 iCloud가 따로 보관한 버전들의 내용
  static func readConflictVersions(_ url: URL) -> [String] {
    let versions = NSFileVersion.unresolvedConflictVersionsOfItem(at: url) ?? []
    return versions.compactMap { version in
      try? String(contentsOf: version.url, encoding: .utf8)
    }
  }

  static func coordinatedRead(_ url: URL) throws -> String {
    var coordinationError: NSError?
    var readError: Error?
    var contents = ""
    NSFileCoordinator(filePresenter: nil).coordinate(
      readingItemAt: url,
      options: [],
      error: &coordinationError
    ) { readURL in
      do {
        contents = try String(contentsOf: readURL, encoding: .utf8)
      } catch {
        readError = error
      }
    }
    if let coordinationError {
      throw coordinationError
    }
    if let readError {
      throw readError
    }
    return contents
  }

  static func coordinatedWrite(_ contents: String, to url: URL) throws {
    var coordinationError: NSError?
    var writeError: Error?
    NSFileCoordinator(filePresenter: nil).coordinate(
      writingItemAt: url,
      options: .forReplacing,
      error: &coordinationError
    ) { writeURL in
      do {
        try contents.write(to: writeURL, atomically: true, encoding: .utf8)
      } catch {
        writeError = error
      }
    }
    if let coordinationError {
      throw coordinationError
    }
    if let writeError {
      throw writeError
    }
  }
}
