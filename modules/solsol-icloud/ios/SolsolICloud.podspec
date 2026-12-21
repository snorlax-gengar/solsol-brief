Pod::Spec.new do |s|
  s.name           = 'SolsolICloud'
  s.version        = '1.0.0'
  s.summary        = 'iCloud Drive backup file access for Solsol diary'
  s.description    = 'Reads and writes the diary backup file in the app iCloud container'
  s.license        = 'MIT'
  s.author         = 'solsol'
  s.homepage       = 'https://github.com/snorlax-gengar/solsol-brief'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: 'https://github.com/snorlax-gengar/solsol-brief.git' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = "**/*.{h,m,swift}"
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
