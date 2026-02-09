import { expect } from "chai";
import { ethers } from "hardhat";

describe("PropertyToken", () => {
  it("should restrict minting to whitelisted users", async () => {
    const [owner, user] = await ethers.getSigners();

    const Token = await ethers.getContractFactory("PropertyToken");
    const token = await Token.deploy("Test Token", "TTK", "PROP-1");
    await token.deployed();

    await expect(token.mint(user.address, 1000)).to.be.revertedWith(
      "PropertyToken: recipient not whitelisted"
    );

    await token.whitelist(user.address);
    await token.mint(user.address, 1000);

    expect(await token.balanceOf(user.address)).to.equal(1000);
  });
});
