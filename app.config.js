const { isIPv4 } = require("node:net");

module.exports = ({ config }) => {
  if (process.env.LEPERAPIA_ONLINE_BUILD === "1") {
    if (process.env.EXPO_PUBLIC_LEPERAPIA_LAN_PREVIEW === "1" ||
        process.env.EXPO_PUBLIC_API_URL !== "https://lepera-clinic-backend.vercel.app/api") {
      throw new Error("A edição online exige a API HTTPS publicada e não pode usar a prévia LAN.");
    }
  }
  if (process.env.EXPO_PUBLIC_LEPERAPIA_LAN_PREVIEW !== "1") {
    return config;
  }

  const apiUrl = URL.parse(process.env.EXPO_PUBLIC_API_URL?.trim() ?? "");
  const host = apiUrl?.hostname ?? "";
  const isPrivateHost =
    isIPv4(host) && /^(10\.|172\.(1[6-9]|2[0-9]|3[01])\.|192\.168\.)/.test(host);

  if (
    process.env.EXPO_PUBLIC_REQUIRE_API_URL !== "1" ||
    apiUrl?.protocol !== "http:" ||
    !isPrivateHost ||
    apiUrl.username ||
    apiUrl.password ||
    apiUrl.search ||
    apiUrl.hash
  ) {
    throw new Error(
      "A prévia LAN exige EXPO_PUBLIC_REQUIRE_API_URL=1 e uma API HTTP em IPv4 privado, sem credenciais na URL.",
    );
  }

  return {
    ...config,
    name: `${config.name} (Prévia)`,
    scheme: "leperapiapacientepreview",
    android: { ...config.android, package: `${config.android.package}.preview` },
    plugins: [...config.plugins, ["./plugins/with-lan-preview", { host }]],
  };
};
