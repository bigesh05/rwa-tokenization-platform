import { expect } from "chai";
import { ethers } from "hardhat";

describe("Escrow", () => {
  it("should allow deposits and settlement", async () => {
    const [owner, payer, payee] = await ethers.getSigners();

    const Mock = await ethers.getContractFactory("MockERC20");
    const mock = await Mock.deploy("Mock USDC", "mUSDC", ethers.utils.parseUnits("1000000", 6));
    await mock.deployed();

    const Escrow = await ethers.getContractFactory("Escrow");
    const escrow = await Escrow.deploy();
    await escrow.deployed();

    await mock.mint(payer.address, ethers.utils.parseUnits("1000", 6));
    await mock.connect(payer).approve(escrow.address, ethers.utils.parseUnits("100", 6));

    const tx = await escrow
      .connect(payer)
      .deposit(mock.address, ethers.utils.parseUnits("100", 6), payee.address, "PROP-1");

    const receipt = await tx.wait();
    const event = receipt.events?.find((e: any) => e.event === "Deposited");
    const orderId = event.args[0];

    await escrow.release(orderId);

    expect(await mock.balanceOf(payee.address)).to.equal(ethers.utils.parseUnits("100", 6));
  });
});
