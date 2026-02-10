import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();

  const tokenAddress = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"; // your Token
  const escrowAddress = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512"; // your Escrow

  const Token = await ethers.getContractFactory("Token");
  const token = Token.attach(tokenAddress);

  const COMPLIANCE_ROLE = await token.COMPLIANCE_ROLE(); // get role hash
  const tx = await token.grantRole(COMPLIANCE_ROLE, escrowAddress); // give Escrow permission
  await tx.wait();

  console.log(`✅ Escrow granted COMPLIANCE_ROLE on Token`);
}

main().catch(console.error);
