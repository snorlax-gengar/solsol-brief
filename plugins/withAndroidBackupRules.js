// Android 자동 백업(Google 계정) 규칙.
// expo-secure-store 기본 규칙은 sharedpref만 포함해서 일기가 담긴 AsyncStorage
// 데이터베이스가 백업되지 않는다. 일기 데이터베이스와 설정은 백업하고,
// PIN이 든 보안 저장소만 뺀다. (PIN은 기기를 옮기면 쓸 수 없으므로 백업하지 않는다.)
const fs = require('fs');
const path = require('path');
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

const RULES = `
    <include domain="database" path="." />
    <include domain="sharedpref" path="." />
    <exclude domain="sharedpref" path="SecureStore" />
    <exclude domain="sharedpref" path="SecureStore.xml" />`;

const FULL_BACKUP = `<?xml version="1.0" encoding="utf-8"?>
<!-- Android 11 이하 -->
<full-backup-content>${RULES}
</full-backup-content>
`;

const EXTRACTION = `<?xml version="1.0" encoding="utf-8"?>
<!-- Android 12 이상 -->
<data-extraction-rules>
  <cloud-backup>${RULES}
  </cloud-backup>
  <device-transfer>${RULES}
  </device-transfer>
</data-extraction-rules>
`;

module.exports = function withAndroidBackupRules(config) {
  config = withDangerousMod(config, [
    'android',
    async (cfg) => {
      const dir = path.join(cfg.modRequest.platformProjectRoot, 'app/src/main/res/xml');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'solsol_backup_rules.xml'), FULL_BACKUP);
      fs.writeFileSync(path.join(dir, 'solsol_data_extraction_rules.xml'), EXTRACTION);
      return cfg;
    },
  ]);
  return withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application[0];
    app.$['android:allowBackup'] = 'true';
    app.$['android:fullBackupContent'] = '@xml/solsol_backup_rules';
    app.$['android:dataExtractionRules'] = '@xml/solsol_data_extraction_rules';
    return cfg;
  });
};
