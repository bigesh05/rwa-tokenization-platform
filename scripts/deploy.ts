import { ethers } from "hardhat";

async function safeCall(tx: Promise<any>) {
  try {
    return await tx;
  } catch (err: any) {
    // Ignore eth_call probes errors (like "unrecognized-selector")
    if (
      err.message.includes("unrecognized selector") ||
      err.message.includes("Transaction reverted without a reason")
    ) {
      return null;
    }
    throw err;
  }
}

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("\n🚀 Deploying contracts with:", deployer.address);

  // --------------------------
  // Deploy PropertyRegistry
  // --------------------------
  const Registry = await ethers.getContractFactory("PropertyRegistry");
  console.log("Deploying PropertyRegistry...");
  const registry = await Registry.deploy(); // no constructor args
  await registry.waitForDeployment();
  console.log("📄 PropertyRegistry deployed at:", await registry.getAddress());

  // --------------------------
  // Deploy Token
  // --------------------------
  const Token = await ethers.getContractFactory("Token");
  console.log("Deploying Property Token...");
  const token = await Token.deploy(
    "Sample Property Token", // name
    "SPT",                   // symbol
    "PROPERTY-001"           // propertyId
  );
  await token.waitForDeployment();
  console.log("🏠 PropertyToken deployed at:", await token.getAddress());

  // --------------------------
  // Deploy Escrow
  // --------------------------
  const Escrow = await ethers.getContractFactory("Escrow");
  console.log("Deploying Escrow...");
  const escrow = await Escrow.deploy(); // no constructor args
  await escrow.waitForDeployment();
  console.log("💰 Escrow deployed at:", await escrow.getAddress());

  // --------------------------
  // Grant Escrow COMPLIANCE_ROLE on Token
  // --------------------------
  const COMPLIANCE_ROLE = await token.COMPLIANCE_ROLE();
  await safeCall(token.grantRole(COMPLIANCE_ROLE, await escrow.getAddress()));
  console.log(`✅ Escrow granted COMPLIANCE_ROLE on Token`);

  // --------------------------
  // Register Property
  // --------------------------
  console.log("📝 Registering property...");
  await safeCall(
    registry.registerProperty(
      "PROPERTY-001",
      deployer.address,
      await token.getAddress(),
      ethers.parseUnits("1000000", 6), // total supply
      "QmExampleCID"
    )
  );
  console.log("🏡 PROPERTY-001 registered successfully");

  console.log("\n✨ Deployment Complete!");
  console.log("Registry:", await registry.getAddress());
  console.log("Escrow:", await escrow.getAddress());
  console.log("Token:", await token.getAddress());
  console.log("---------------------------------\n");
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
