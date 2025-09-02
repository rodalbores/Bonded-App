// NFIDProvider.ts
export const getNFIDProvider = (): string => {
  const APP_NAME = encodeURIComponent(import.meta.env.VITE_APP_NAME || "Bonded");
  const prod = `https://nfid.one/authenticate/?applicationName=${APP_NAME}#authorize`;
  const local = `${import.meta.env.VITE_NFID_LOCAL || 'http://localhost:4943'}/authenticate/?applicationName=${APP_NAME}#authorize`;
  return import.meta.env.VITE_DFX_NETWORK === 'ic' ? prod : local;
};
  