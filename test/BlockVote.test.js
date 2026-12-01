import { expect } from "chai";
import { network } from "hardhat";

const { ethers, networkHelpers } = await network.create({
  network: "hardhatMainnet",
});

const FIRST_CANDIDATE = "Abdelrahman Elnagdy";
const SECOND_CANDIDATE = "Mina";
const ELECTION_DURATION = 3_600n;

async function deployBlockVoteFixture() {
  const [
    administrator,
    voterOne,
    voterTwo,
    voterThree,
    voterFour,
    outsider,
  ] = await ethers.getSigners();
  const blockVote = await ethers.deployContract("BlockVote");
  await blockVote.waitForDeployment();

  return {
    blockVote,
    administrator,
    voterOne,
    voterTwo,
    voterThree,
    voterFour,
    outsider,
  };
}

async function deployConfiguredElectionFixture() {
  const context = await deployBlockVoteFixture();
  const { blockVote, voterOne, voterTwo, voterThree, voterFour } = context;

  await blockVote.registerCandidate(FIRST_CANDIDATE);
  await blockVote.registerCandidate(SECOND_CANDIDATE);

  for (const voter of [voterOne, voterTwo, voterThree, voterFour]) {
    await blockVote.registerVoter(voter.address);
  }

  return context;
}

async function deployStartedElectionFixture() {
  const context = await deployConfiguredElectionFixture();
  await context.blockVote.startElection(ELECTION_DURATION);

  return {
    ...context,
    deadline: await context.blockVote.votingDeadline(),
  };
}

describe("BlockVote", function () {
  describe("Deployment", function () {
    it("sets the deployer as the permanent administrator", async function () {
      const { blockVote, administrator } = await networkHelpers.loadFixture(
        deployBlockVoteFixture,
      );

      expect(await blockVote.administrator()).to.equal(administrator.address);
    });

    it("starts with empty election data in the registration phase", async function () {
      const { blockVote } = await networkHelpers.loadFixture(
        deployBlockVoteFixture,
      );

      expect(await blockVote.candidateCount()).to.equal(0n);
      expect(await blockVote.registeredVoterCount()).to.equal(0n);
      expect(await blockVote.totalVotes()).to.equal(0n);
      expect(await blockVote.electionStarted()).to.equal(false);
      expect(await blockVote.votingStartTime()).to.equal(0n);
      expect(await blockVote.votingDeadline()).to.equal(0n);
      expect(await blockVote.getElectionStatus()).to.equal(0n);
      expect(await blockVote.isVotingOpen()).to.equal(false);
    });

    it("publishes the two assignment candidate names", async function () {
      const { blockVote } = await networkHelpers.loadFixture(
        deployBlockVoteFixture,
      );

      expect(await blockVote.REQUIRED_CANDIDATE_COUNT()).to.equal(2n);
      expect(await blockVote.FIRST_CANDIDATE_NAME()).to.equal(FIRST_CANDIDATE);
      expect(await blockVote.SECOND_CANDIDATE_NAME()).to.equal(
        SECOND_CANDIDATE,
      );
    });
  });

  describe("Candidate registration", function () {
    it("lets the administrator register exactly the required candidates", async function () {
      const { blockVote } = await networkHelpers.loadFixture(
        deployBlockVoteFixture,
      );

      await expect(blockVote.registerCandidate(FIRST_CANDIDATE))
        .to.emit(blockVote, "CandidateRegistered")
        .withArgs(1n, FIRST_CANDIDATE);
      await expect(blockVote.registerCandidate(SECOND_CANDIDATE))
        .to.emit(blockVote, "CandidateRegistered")
        .withArgs(2n, SECOND_CANDIDATE);

      const firstCandidate = await blockVote.getCandidate(1n);
      const secondCandidate = await blockVote.getCandidate(2n);
      const allCandidates = await blockVote.getCandidates();

      expect(firstCandidate.id).to.equal(1n);
      expect(firstCandidate.name).to.equal(FIRST_CANDIDATE);
      expect(firstCandidate.voteCount).to.equal(0n);
      expect(secondCandidate.id).to.equal(2n);
      expect(secondCandidate.name).to.equal(SECOND_CANDIDATE);
      expect(secondCandidate.voteCount).to.equal(0n);
      expect(allCandidates).to.have.lengthOf(2);
      expect(allCandidates[0].name).to.equal(FIRST_CANDIDATE);
      expect(allCandidates[1].name).to.equal(SECOND_CANDIDATE);
      expect(await blockVote.candidateCount()).to.equal(2n);
    });

    it("rejects candidate registration by a non-administrator", async function () {
      const { blockVote, outsider } = await networkHelpers.loadFixture(
        deployBlockVoteFixture,
      );

      await expect(
        blockVote.connect(outsider).registerCandidate(FIRST_CANDIDATE),
      )
        .to.be.revertedWithCustomError(blockVote, "Unauthorized")
        .withArgs(outsider.address);
    });

    it("enforces the required candidate names and deterministic order", async function () {
      const { blockVote } = await networkHelpers.loadFixture(
        deployBlockVoteFixture,
      );

      await expect(blockVote.registerCandidate(SECOND_CANDIDATE))
        .to.be.revertedWithCustomError(blockVote, "InvalidCandidateName")
        .withArgs(SECOND_CANDIDATE);

      await blockVote.registerCandidate(FIRST_CANDIDATE);

      await expect(blockVote.registerCandidate(FIRST_CANDIDATE))
        .to.be.revertedWithCustomError(blockVote, "InvalidCandidateName")
        .withArgs(FIRST_CANDIDATE);
    });

    it("rejects any third candidate", async function () {
      const { blockVote } = await networkHelpers.loadFixture(
        deployConfiguredElectionFixture,
      );

      await expect(
        blockVote.registerCandidate("Third candidate"),
      ).to.be.revertedWithCustomError(blockVote, "CandidateLimitReached");
    });

    it("rejects reads for invalid candidate IDs", async function () {
      const { blockVote } = await networkHelpers.loadFixture(
        deployConfiguredElectionFixture,
      );

      await expect(blockVote.getCandidate(0n))
        .to.be.revertedWithCustomError(blockVote, "InvalidCandidateId")
        .withArgs(0n);
      await expect(blockVote.getCandidate(3n))
        .to.be.revertedWithCustomError(blockVote, "InvalidCandidateId")
        .withArgs(3n);
    });
  });

  describe("Voter registration", function () {
    it("lets the administrator register an eligible wallet", async function () {
      const { blockVote, voterOne } = await networkHelpers.loadFixture(
        deployBlockVoteFixture,
      );

      await expect(blockVote.registerVoter(voterOne.address))
        .to.emit(blockVote, "VoterRegistered")
        .withArgs(voterOne.address);

      const voter = await blockVote.voters(voterOne.address);
      expect(voter.isRegistered).to.equal(true);
      expect(voter.hasVoted).to.equal(false);
      expect(voter.selectedCandidateId).to.equal(0n);
      expect(await blockVote.registeredVoterCount()).to.equal(1n);
    });

    it("rejects voter registration by a non-administrator", async function () {
      const { blockVote, voterOne, outsider } =
        await networkHelpers.loadFixture(deployBlockVoteFixture);

      await expect(
        blockVote.connect(outsider).registerVoter(voterOne.address),
      )
        .to.be.revertedWithCustomError(blockVote, "Unauthorized")
        .withArgs(outsider.address);
    });

    it("rejects the zero address and duplicate registrations", async function () {
      const { blockVote, voterOne } = await networkHelpers.loadFixture(
        deployBlockVoteFixture,
      );

      await expect(
        blockVote.registerVoter(ethers.ZeroAddress),
      ).to.be.revertedWithCustomError(blockVote, "ZeroAddress");

      await blockVote.registerVoter(voterOne.address);
      await expect(blockVote.registerVoter(voterOne.address))
        .to.be.revertedWithCustomError(blockVote, "VoterAlreadyRegistered")
        .withArgs(voterOne.address);
    });
  });

  describe("Election start", function () {
    it("lets only the administrator start a fully configured election", async function () {
      const { blockVote, outsider } = await networkHelpers.loadFixture(
        deployConfiguredElectionFixture,
      );

      await expect(
        blockVote.connect(outsider).startElection(ELECTION_DURATION),
      )
        .to.be.revertedWithCustomError(blockVote, "Unauthorized")
        .withArgs(outsider.address);

      const startTransaction = await blockVote.startElection(ELECTION_DURATION);
      const startTime = await blockVote.votingStartTime();
      const deadline = await blockVote.votingDeadline();

      await expect(startTransaction)
        .to.emit(blockVote, "ElectionStarted")
        .withArgs(startTime, deadline);
      expect(deadline - startTime).to.equal(ELECTION_DURATION);
      expect(await blockVote.electionStarted()).to.equal(true);
      expect(await blockVote.getElectionStatus()).to.equal(1n);
      expect(await blockVote.isVotingOpen()).to.equal(true);
    });

    it("requires both candidates before the election can start", async function () {
      const { blockVote } = await networkHelpers.loadFixture(
        deployBlockVoteFixture,
      );

      await expect(blockVote.startElection(ELECTION_DURATION))
        .to.be.revertedWithCustomError(blockVote, "CandidatesIncomplete")
        .withArgs(0n, 2n);

      await blockVote.registerCandidate(FIRST_CANDIDATE);
      await expect(blockVote.startElection(ELECTION_DURATION))
        .to.be.revertedWithCustomError(blockVote, "CandidatesIncomplete")
        .withArgs(1n, 2n);
    });

    it("rejects a zero-second election duration", async function () {
      const { blockVote } = await networkHelpers.loadFixture(
        deployConfiguredElectionFixture,
      );

      await expect(
        blockVote.startElection(0n),
      ).to.be.revertedWithCustomError(blockVote, "InvalidDuration");
    });

    it("prevents election restart and all later registration changes", async function () {
      const { blockVote, outsider } = await networkHelpers.loadFixture(
        deployStartedElectionFixture,
      );

      await expect(
        blockVote.startElection(ELECTION_DURATION),
      ).to.be.revertedWithCustomError(blockVote, "ElectionAlreadyStarted");
      await expect(
        blockVote.registerVoter(outsider.address),
      ).to.be.revertedWithCustomError(blockVote, "ElectionAlreadyStarted");
      await expect(
        blockVote.registerCandidate("Another candidate"),
      ).to.be.revertedWithCustomError(blockVote, "ElectionAlreadyStarted");
    });
  });

  describe("Voting", function () {
    it("rejects voting before the administrator starts the election", async function () {
      const { blockVote, voterOne } = await networkHelpers.loadFixture(
        deployConfiguredElectionFixture,
      );

      await expect(
        blockVote.connect(voterOne).vote(1n),
      ).to.be.revertedWithCustomError(blockVote, "ElectionNotStarted");
    });

    it("records one vote and emits VoteCast with its block timestamp", async function () {
      const { blockVote, voterOne } = await networkHelpers.loadFixture(
        deployStartedElectionFixture,
      );

      const voteTransaction = await blockVote.connect(voterOne).vote(1n);
      const voteReceipt = await voteTransaction.wait();
      const voteBlock = await ethers.provider.getBlock(voteReceipt.blockNumber);

      await expect(voteTransaction)
        .to.emit(blockVote, "VoteCast")
        .withArgs(voterOne.address, 1n, BigInt(voteBlock.timestamp));

      const voter = await blockVote.voters(voterOne.address);
      const firstCandidate = await blockVote.getCandidate(1n);
      const secondCandidate = await blockVote.getCandidate(2n);

      expect(voter.isRegistered).to.equal(true);
      expect(voter.hasVoted).to.equal(true);
      expect(voter.selectedCandidateId).to.equal(1n);
      expect(firstCandidate.voteCount).to.equal(1n);
      expect(secondCandidate.voteCount).to.equal(0n);
      expect(await blockVote.totalVotes()).to.equal(1n);
    });

    it("rejects an unregistered wallet", async function () {
      const { blockVote, outsider } = await networkHelpers.loadFixture(
        deployStartedElectionFixture,
      );

      await expect(blockVote.connect(outsider).vote(1n))
        .to.be.revertedWithCustomError(blockVote, "VoterNotRegistered")
        .withArgs(outsider.address);
    });

    it("rejects a second vote from the same wallet", async function () {
      const { blockVote, voterOne } = await networkHelpers.loadFixture(
        deployStartedElectionFixture,
      );

      await blockVote.connect(voterOne).vote(1n);

      await expect(blockVote.connect(voterOne).vote(2n))
        .to.be.revertedWithCustomError(blockVote, "VoterAlreadyVoted")
        .withArgs(voterOne.address);
      expect(await blockVote.totalVotes()).to.equal(1n);
    });

    it("rejects candidate IDs outside the registered range", async function () {
      const { blockVote, voterOne } = await networkHelpers.loadFixture(
        deployStartedElectionFixture,
      );

      await expect(blockVote.connect(voterOne).vote(0n))
        .to.be.revertedWithCustomError(blockVote, "InvalidCandidateId")
        .withArgs(0n);
      await expect(blockVote.connect(voterOne).vote(3n))
        .to.be.revertedWithCustomError(blockVote, "InvalidCandidateId")
        .withArgs(3n);
    });

    it("rejects voting exactly at the exclusive deadline", async function () {
      const { blockVote, voterOne, deadline } =
        await networkHelpers.loadFixture(deployStartedElectionFixture);

      await networkHelpers.time.setNextBlockTimestamp(deadline);

      await expect(blockVote.connect(voterOne).vote(1n))
        .to.be.revertedWithCustomError(blockVote, "ElectionEnded")
        .withArgs(deadline);
    });

    it("reports the election as ended and rejects later votes", async function () {
      const { blockVote, voterOne, deadline } =
        await networkHelpers.loadFixture(deployStartedElectionFixture);

      await networkHelpers.time.increaseTo(deadline + 1n);

      expect(await blockVote.getElectionStatus()).to.equal(2n);
      expect(await blockVote.isVotingOpen()).to.equal(false);
      await expect(blockVote.connect(voterOne).vote(1n))
        .to.be.revertedWithCustomError(blockVote, "ElectionEnded")
        .withArgs(deadline);
    });
  });

  describe("Results", function () {
    it("rejects result requests before the election starts", async function () {
      const { blockVote } = await networkHelpers.loadFixture(
        deployConfiguredElectionFixture,
      );

      await expect(
        blockVote.getResult(),
      ).to.be.revertedWithCustomError(blockVote, "ElectionNotStarted");
    });

    it("rejects result requests while voting is active", async function () {
      const { blockVote, deadline } = await networkHelpers.loadFixture(
        deployStartedElectionFixture,
      );

      await expect(blockVote.getResult())
        .to.be.revertedWithCustomError(blockVote, "ElectionStillActive")
        .withArgs(deadline);
    });

    it("announces Abdelrahman Elnagdy when candidate 1 has more votes", async function () {
      const { blockVote, voterOne, voterTwo, voterThree, deadline } =
        await networkHelpers.loadFixture(deployStartedElectionFixture);

      await blockVote.connect(voterOne).vote(1n);
      await blockVote.connect(voterTwo).vote(1n);
      await blockVote.connect(voterThree).vote(2n);
      await networkHelpers.time.increaseTo(deadline);

      const [isTie, winnerId, result] = await blockVote.getResult();
      expect(isTie).to.equal(false);
      expect(winnerId).to.equal(1n);
      expect(result).to.equal(FIRST_CANDIDATE);
      expect((await blockVote.getCandidate(1n)).voteCount).to.equal(2n);
      expect((await blockVote.getCandidate(2n)).voteCount).to.equal(1n);
      expect(await blockVote.totalVotes()).to.equal(3n);
    });

    it("announces Mina when candidate 2 has more votes", async function () {
      const { blockVote, voterOne, voterTwo, deadline } =
        await networkHelpers.loadFixture(deployStartedElectionFixture);

      await blockVote.connect(voterOne).vote(2n);
      await blockVote.connect(voterTwo).vote(2n);
      await networkHelpers.time.increaseTo(deadline);

      const [isTie, winnerId, result] = await blockVote.getResult();
      expect(isTie).to.equal(false);
      expect(winnerId).to.equal(2n);
      expect(result).to.equal(SECOND_CANDIDATE);
    });

    it("detects a tie when both candidates receive equal votes", async function () {
      const { blockVote, voterOne, voterTwo, deadline } =
        await networkHelpers.loadFixture(deployStartedElectionFixture);

      await blockVote.connect(voterOne).vote(1n);
      await blockVote.connect(voterTwo).vote(2n);
      await networkHelpers.time.increaseTo(deadline);

      const [isTie, winnerId, result] = await blockVote.getResult();
      expect(isTie).to.equal(true);
      expect(winnerId).to.equal(0n);
      expect(result).to.equal("Tie");
      expect(await blockVote.totalVotes()).to.equal(2n);
    });

    it("also reports a tie when no voter casts a ballot", async function () {
      const { blockVote, deadline } = await networkHelpers.loadFixture(
        deployStartedElectionFixture,
      );

      await networkHelpers.time.increaseTo(deadline);

      const [isTie, winnerId, result] = await blockVote.getResult();
      expect(isTie).to.equal(true);
      expect(winnerId).to.equal(0n);
      expect(result).to.equal("Tie");
      expect(await blockVote.totalVotes()).to.equal(0n);
    });
  });
});
