# frozen_string_literal: true

cask "curfew" do
  version "0.4.0"
  sha256 "cc50b9480c801f859e7a08bdf36177b3dfde3c0d8422d2ca90c8cfa445ed7984"

  url "https://github.com/TheHypertextStudio/curfew/releases/download/v#{version}/Curfew-v#{version}.dmg"
  name "Curfew"
  desc "Enforced work boundaries and end-of-day shutdown"
  homepage "https://thecurfew.app/"

  livecheck do
    url :url
    strategy :github_latest
  end

  # `Curfew` depends on macOS 26 — deployment target in the Xcode project.
  depends_on macos: :tahoe

  app "Curfew.app"
  # `curfew-ctl` and `curfew-mcp` ship inside the app bundle's Resources.
  # Exposing them on `$PATH` lets shell scripts and MCP hosts locate them
  # without referencing the bundle path.
  binary "#{appdir}/Curfew.app/Contents/Resources/curfew-ctl"
  binary "#{appdir}/Curfew.app/Contents/Resources/curfew-mcp"

  uninstall early_script: {
              executable:   "#{appdir}/Curfew.app/Contents/MacOS/Curfew",
              args:         ["--unregister-background-service"],
              must_succeed: true,
            },
            quit:         "studio.hypertext.apps.curfew"

  zap trash: [
    "~/Library/Application Support/Curfew",
    "~/Library/Caches/studio.hypertext.curfew",
    "~/Library/Group Containers/group.studio.hypertext.curfew/Curfew",
    "~/Library/LaunchAgents/studio.hypertext.curfew.lockdown.plist",
    "~/Library/Preferences/studio.hypertext.curfew.plist",
  ]
end
