import { expect } from "chai";
import { network } from "hardhat";

describe("BlockVote development environment", function () {
  it("provides the configured local chain and funded development accounts", async function () {
    const { ethers, provider } = await network.create({
      network: "hardhatMainnet",
    });

    const chainId = await provider.request({ method: "eth_chainId" });
    const signers = await ethers.getSigners();
    const firstBalance = await ethers.provider.getBalance(signers[0].address);

    expect(chainId).to.equal("0x7a69");
    expect(signers.length).to.be.greaterThan(1);
    expect(firstBalance).to.be.greaterThan(0n);
  });
});
