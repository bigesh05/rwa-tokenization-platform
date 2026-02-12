import { ethers } from "hardhat";

// Safe call wrapper that logs failures
async function safeCall(tx: Promise<any>, description: string) {
  try {
    return await tx;
  } catch (err: any) {
    if (
      err.message.includes("unrecognized selector") ||
      err.message.includes("Transaction reverted without a reason")
    ) {
      console.warn(`⚠ SafeCall failed: ${description} ➡ ${err.message}`);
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
  const registry = await Registry.deploy();
  await registry.waitForDeployment();
  console.log("📄 PropertyRegistry deployed at:", await registry.getAddress());

  // --------------------------
  // Deploy Escrow
  // --------------------------
  const Escrow = await ethers.getContractFactory("Escrow");
  const escrow = await Escrow.deploy();
  await escrow.waitForDeployment();
  console.log("💰 Escrow deployed at:", await escrow.getAddress());

  // --------------------------
  // Define your properties
  // --------------------------
  const properties = [
    { id: "PROPERTY-001", name: "London Commercial Tower", symbol: "LCOMM", supply: "50000", cid: "QmLondon" },
    { id: "PROPERTY-002", name: "Dubai Marina Apartment", symbol: "DMAPT", supply: "90000", cid: "QmDubai" },
    { id: "PROPERTY-003", name: "New York Times Square Office", symbol: "NYTSQ", supply: "30000", cid: "QmNY" },
  ];

  const tokenAddresses: Record<string, string> = {};

  // --------------------------
  // Deploy tokens & register properties
  // --------------------------
  const Token = await ethers.getContractFactory("Token");

  for (const prop of properties) {
    console.log(`🏠 Deploying token for ${prop.name}...`);
    const token = await Token.deploy(prop.name, prop.symbol, prop.id);
    await token.waitForDeployment();
    const tokenAddress = await token.getAddress();
    console.log(`✅ Token deployed at: ${tokenAddress}`);

    // Grant Escrow COMPLIANCE_ROLE
    const COMPLIANCE_ROLE = await token.COMPLIANCE_ROLE();
    const granted = await safeCall(
      token.grantRole(COMPLIANCE_ROLE, await escrow.getAddress()),
      `Grant COMPLIANCE_ROLE to Escrow for ${prop.symbol}`
    );
    if (!granted) console.warn(`⚠ Escrow may not have COMPLIANCE_ROLE for ${prop.symbol}!`);

    // Register property in registry
    const registered = await safeCall(
      registry.registerProperty(
        prop.id,
        deployer.address,
        tokenAddress,
        ethers.parseUnits(prop.supply, 6),
        prop.cid
      ),
      `Register property ${prop.name}`
    );
    if (!registered) console.warn(`⚠ Property ${prop.name} registration may have failed!`);

    tokenAddresses[prop.symbol] = tokenAddress;
    console.log(`📝 ${prop.name} registered successfully (if no warnings above)`);
  }

  console.log("\n✨ Deployment Complete!");
  console.log("Registry:", await registry.getAddress());
  console.log("Escrow:", await escrow.getAddress());
  console.log("Tokens:", tokenAddresses);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
