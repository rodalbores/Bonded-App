// NFIDProvider.ts
export const getNFIDProvider = (): string => {
  const APP_NAME = encodeURIComponent(import.meta.env.VITE_APP_NAME || "Bonded");
  const TUNNEL_DOMAIN = import.meta.env.VITE_NFID_LOCAL;

  const appName = "Bonded-App"
  
  const identityProvider = import.meta.env.VITE_DFX_NETWORK === "ic"
    ? `https://nfid.one/authenticate/?applicationName=${encodeURIComponent(appName)}#authorize`
    : `${TUNNEL_DOMAIN || import.meta.env.VITE_NFID_LOCAL}/authenticate/?applicationName=${APP_NAME}#authorize`;
  
  return identityProvider;
};
  