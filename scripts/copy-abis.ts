import fs from "fs";
import path from "path";

const artifactsPath = path.join(__dirname, "../artifacts/contracts");
const frontendAbiPath = path.join(__dirname, "../rwa-frontend/src/contracts/abi");

// Ensure frontend folder exists
if (!fs.existsSync(frontendAbiPath)) {
  fs.mkdirSync(frontendAbiPath, { recursive: true });
}

// Correct contract names based on artifacts
const contracts = ["PropertyRegistry", "Escrow", "Token"];

contracts.forEach((contract) => {
  const artifactFile = path.join(artifactsPath, `${contract}.sol/${contract}.json`);
  const destFile = path.join(frontendAbiPath, `${contract}.json`);

  if (fs.existsSync(artifactFile)) {
    const artifact = JSON.parse(fs.readFileSync(artifactFile, "utf8"));
    // Write only the ABI array
    fs.writeFileSync(destFile, JSON.stringify(artifact.abi, null, 2));
    console.log(`✅ Copied ${contract} ABI to frontend (ABI only)`);
  } else {
    console.warn(`⚠ Artifact for ${contract} not found at ${artifactFile}`);
  }
});
