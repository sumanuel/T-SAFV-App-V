// Arranca Expo apuntando a la API local (T-SAFV-API: "npm run local").
//
//   npm run start:local              -> emulador Android (10.0.2.2 = este equipo)
//   npm run start:local -- --lan IP  -> telefono en la misma red (API con --lan)
//
// La variable vive solo en este proceso: ningun archivo queda apuntando a local.
const { spawn } = require("child_process");

const args = process.argv.slice(2);
const lanIndex = args.indexOf("--lan");
let host = "10.0.2.2";
if (lanIndex !== -1) {
  host = args[lanIndex + 1];
  if (!host) {
    console.error("Indica la IP de este equipo: --lan 192.168.x.x");
    process.exit(1);
  }
  args.splice(lanIndex, 2);
}

const url = `http://${host}:${process.env.LOCAL_API_PORT || 3000}`;
console.log("App apuntando a la API LOCAL:", url);

// --clear: Metro cachea el valor de la variable entre arranques.
spawn("npx", ["expo", "start", "--clear", ...args], {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, EXPO_PUBLIC_API_URL: url },
});
