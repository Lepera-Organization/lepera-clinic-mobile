const { mkdir, writeFile } = require("node:fs/promises");
const { join } = require("node:path");
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require("expo/config-plugins");

module.exports = function withLanPreview(config, { host }) {
  config = withAndroidManifest(config, (config) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(config.modResults);
    application.$["android:networkSecurityConfig"] = "@xml/leperapia_lan_preview";
    return config;
  });

  return withDangerousMod(config, ["android", async (config) => {
    const resDir = join(config.modRequest.platformProjectRoot, "app", "src", "main", "res", "xml");
    await mkdir(resDir, { recursive: true });
    await writeFile(join(resDir, "leperapia_lan_preview.xml"), `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
  <base-config cleartextTrafficPermitted="false" />
  <domain-config cleartextTrafficPermitted="true">
    <domain includeSubdomains="false">${host}</domain>
  </domain-config>
</network-security-config>
`);
    return config;
  }]);
};
