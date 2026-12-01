// SPDX-License-Identifier: MIT
pragma solidity ^0.8.31;

/**
 * @title BlockVote
 * @notice Runs one administrator-managed election with exactly two candidates.
 * @dev All election data is stored on-chain. The contract deliberately has no
 *      reset or result-editing function, so an election cannot be restarted or
 *      its result changed after votes have been recorded.
 */
contract BlockVote {
    /**
     * @notice Stores a wallet's eligibility and ballot state.
     * @param isRegistered True after the administrator registers the wallet.
     * @param hasVoted True after the wallet casts its one allowed vote.
     * @param selectedCandidateId The chosen candidate ID, or zero before voting.
     */
    struct Voter {
        bool isRegistered;
        bool hasVoted;
        uint256 selectedCandidateId;
    }

    /**
     * @notice Stores the public details and total votes for one candidate.
     * @param id The candidate's one-based ID.
     * @param name The candidate's required display name.
     * @param voteCount The number of valid votes received by the candidate.
     */
    struct Candidate {
        uint256 id;
        string name;
        uint256 voteCount;
    }

    /**
     * @notice Describes the current phase of the one-time election.
     * @dev Registration changes are allowed only in Registration. The status
     *      changes from Active to Ended automatically when the deadline arrives.
     */
    enum ElectionStatus {
        Registration,
        Active,
        Ended
    }

    /// @notice Raised when a non-administrator calls an administrative function.
    error Unauthorized(address caller);

    /// @notice Raised when a zero wallet address is supplied for registration.
    error ZeroAddress();

    /// @notice Raised when the administrator tries to register a wallet twice.
    error VoterAlreadyRegistered(address voter);

    /// @notice Raised when registration or election start is attempted again.
    error ElectionAlreadyStarted();

    /// @notice Raised when more than the required two candidates are requested.
    error CandidateLimitReached();

    /// @notice Raised when a candidate is not registered with the required name and order.
    error InvalidCandidateName(string providedName);

    /// @notice Raised when the administrator starts before both candidates exist.
    error CandidatesIncomplete(uint256 registered, uint256 required);

    /// @notice Raised when an election duration of zero is supplied.
    error InvalidDuration();

    /// @notice Raised when an action requires an election that has started.
    error ElectionNotStarted();

    /// @notice Raised when results are requested before the deadline.
    error ElectionStillActive(uint256 deadline);

    /// @notice Raised when a vote is submitted at or after the deadline.
    error ElectionEnded(uint256 deadline);

    /// @notice Raised when an unregistered wallet attempts to vote.
    error VoterNotRegistered(address voter);

    /// @notice Raised when a wallet attempts to cast a second vote.
    error VoterAlreadyVoted(address voter);

    /// @notice Raised when a candidate ID does not identify a registered candidate.
    error InvalidCandidateId(uint256 candidateId);

    /**
     * @notice Emitted after the administrator registers an eligible voter.
     * @param voter The wallet that was registered.
     */
    event VoterRegistered(address indexed voter);

    /**
     * @notice Emitted after one of the two required candidates is registered.
     * @param candidateId The candidate's one-based ID.
     * @param name The candidate's name.
     */
    event CandidateRegistered(uint256 indexed candidateId, string name);

    /**
     * @notice Emitted when the administrator starts the one-time election.
     * @param startTime The block timestamp at which voting opened.
     * @param deadline The first block timestamp at which voting is closed.
     */
    event ElectionStarted(uint256 startTime, uint256 deadline);

    /**
     * @notice Emitted for every successfully recorded vote.
     * @param voter The registered wallet that cast the vote.
     * @param candidateId The selected candidate's ID.
     * @param timestamp The block timestamp at which the vote was recorded.
     */
    event VoteCast(
        address indexed voter,
        uint256 indexed candidateId,
        uint256 timestamp
    );

    /// @notice The number of candidates required by this assignment.
    uint256 public constant REQUIRED_CANDIDATE_COUNT = 2;

    /// @notice The required name for candidate ID 1.
    string public constant FIRST_CANDIDATE_NAME = "Abdelrahman Elnagdy";

    /// @notice The required name for candidate ID 2.
    string public constant SECOND_CANDIDATE_NAME = "Mina";

    /// @notice The immutable administrator, set to the contract deployer.
    address public immutable administrator;

    /// @notice Maps each wallet address to its registration and voting state.
    mapping(address => Voter) public voters;

    /// @notice Maps each one-based candidate ID to its public candidate data.
    mapping(uint256 => Candidate) public candidates;

    /// @notice The number of eligible voter wallets registered by the administrator.
    uint256 public registeredVoterCount;

    /// @notice The number of candidates registered by the administrator.
    uint256 public candidateCount;

    /// @notice The total number of valid votes recorded across both candidates.
    uint256 public totalVotes;

    /// @notice True permanently after the administrator starts the election.
    bool public electionStarted;

    /// @notice The block timestamp at which voting started, or zero beforehand.
    uint256 public votingStartTime;

    /// @notice The exclusive voting deadline, or zero before the election starts.
    uint256 public votingDeadline;

    /**
     * @notice Restricts a function to the administrator wallet.
     */
    modifier onlyAdministrator() {
        if (msg.sender != administrator) {
            revert Unauthorized(msg.sender);
        }
        _;
    }

    /**
     * @notice Restricts registration changes to the period before voting starts.
     */
    modifier beforeElectionStarts() {
        if (electionStarted) {
            revert ElectionAlreadyStarted();
        }
        _;
    }

    /**
     * @notice Allows voting only from a registered wallet that has not voted.
     * @dev This modifier enforces both voter eligibility and one vote per address.
     */
    modifier onlyRegisteredVoterWhoHasNotVoted() {
        Voter storage voter = voters[msg.sender];

        if (!voter.isRegistered) {
            revert VoterNotRegistered(msg.sender);
        }
        if (voter.hasVoted) {
            revert VoterAlreadyVoted(msg.sender);
        }
        _;
    }

    /**
     * @notice Sets the deploying wallet as the permanent administrator.
     */
    constructor() {
        administrator = msg.sender;
    }

    /**
     * @notice Registers one wallet as eligible to vote.
     * @dev Only the administrator can call this function, and only before start.
     * @param voterAddress The wallet address to register.
     */
    function registerVoter(
        address voterAddress
    ) external onlyAdministrator beforeElectionStarts {
        if (voterAddress == address(0)) {
            revert ZeroAddress();
        }
        if (voters[voterAddress].isRegistered) {
            revert VoterAlreadyRegistered(voterAddress);
        }

        voters[voterAddress] = Voter({
            isRegistered: true,
            hasVoted: false,
            selectedCandidateId: 0
        });
        registeredVoterCount += 1;

        emit VoterRegistered(voterAddress);
    }

    /**
     * @notice Registers the next required candidate.
     * @dev Candidate 1 must be Abdelrahman Elnagdy and candidate 2 must be Mina.
     *      The fixed order keeps the IDs deterministic for tests and the frontend.
     * @param name The exact required name for the next candidate ID.
     */
    function registerCandidate(
        string calldata name
    ) external onlyAdministrator beforeElectionStarts {
        if (candidateCount == REQUIRED_CANDIDATE_COUNT) {
            revert CandidateLimitReached();
        }

        string memory expectedName = candidateCount == 0
            ? FIRST_CANDIDATE_NAME
            : SECOND_CANDIDATE_NAME;

        if (!_stringsEqual(name, expectedName)) {
            revert InvalidCandidateName(name);
        }

        uint256 candidateId = candidateCount + 1;
        candidates[candidateId] = Candidate({
            id: candidateId,
            name: name,
            voteCount: 0
        });
        candidateCount = candidateId;

        emit CandidateRegistered(candidateId, name);
    }

    /**
     * @notice Starts voting once and creates the timestamp-based deadline.
     * @dev Registration closes permanently as soon as this transaction succeeds.
     * @param durationInSeconds The number of seconds for which voting remains open.
     */
    function startElection(
        uint256 durationInSeconds
    ) external onlyAdministrator beforeElectionStarts {
        if (candidateCount != REQUIRED_CANDIDATE_COUNT) {
            revert CandidatesIncomplete(
                candidateCount,
                REQUIRED_CANDIDATE_COUNT
            );
        }
        if (durationInSeconds == 0) {
            revert InvalidDuration();
        }

        electionStarted = true;
        votingStartTime = block.timestamp;
        votingDeadline = block.timestamp + durationInSeconds;

        emit ElectionStarted(votingStartTime, votingDeadline);
    }

    /**
     * @notice Casts the caller's single vote for a registered candidate.
     * @dev Voting is open while `block.timestamp < votingDeadline`. State is
     *      updated before the event is emitted, and no external calls are made.
     * @param candidateId The ID of the selected candidate (1 or 2).
     */
    function vote(
        uint256 candidateId
    ) external onlyRegisteredVoterWhoHasNotVoted {
        if (!electionStarted) {
            revert ElectionNotStarted();
        }
        if (block.timestamp >= votingDeadline) {
            revert ElectionEnded(votingDeadline);
        }
        if (candidateId == 0 || candidateId > candidateCount) {
            revert InvalidCandidateId(candidateId);
        }

        Voter storage voter = voters[msg.sender];
        voter.hasVoted = true;
        voter.selectedCandidateId = candidateId;

        candidates[candidateId].voteCount += 1;
        totalVotes += 1;

        emit VoteCast(msg.sender, candidateId, block.timestamp);
    }

    /**
     * @notice Returns validated details for one registered candidate.
     * @param candidateId The one-based candidate ID to read.
     * @return candidate The candidate's ID, name, and live vote count.
     */
    function getCandidate(
        uint256 candidateId
    ) external view returns (Candidate memory candidate) {
        if (candidateId == 0 || candidateId > candidateCount) {
            revert InvalidCandidateId(candidateId);
        }

        return candidates[candidateId];
    }

    /**
     * @notice Returns all currently registered candidates in ID order.
     * @return registeredCandidates A memory array containing the candidate data.
     */
    function getCandidates()
        external
        view
        returns (Candidate[] memory registeredCandidates)
    {
        registeredCandidates = new Candidate[](candidateCount);

        for (uint256 candidateId = 1; candidateId <= candidateCount; ) {
            registeredCandidates[candidateId - 1] = candidates[candidateId];

            unchecked {
                candidateId += 1;
            }
        }
    }

    /**
     * @notice Reports the current registration, active, or ended phase.
     * @return status The current `ElectionStatus` enum value.
     */
    function getElectionStatus()
        public
        view
        returns (ElectionStatus status)
    {
        if (!electionStarted) {
            return ElectionStatus.Registration;
        }
        if (block.timestamp < votingDeadline) {
            return ElectionStatus.Active;
        }
        return ElectionStatus.Ended;
    }

    /**
     * @notice Reports whether a vote can currently be accepted.
     * @return True only after start and strictly before the deadline.
     */
    function isVotingOpen() external view returns (bool) {
        return getElectionStatus() == ElectionStatus.Active;
    }

    /**
     * @notice Determines the immutable winner or tie after voting closes.
     * @dev The result is calculated from stored vote counts; no privileged result
     *      setter exists. A tie returns candidate ID zero and the text "Tie".
     * @return isTie True when both candidates have the same vote count.
     * @return winnerId The winning candidate ID, or zero for a tie.
     * @return result The winning candidate name, or "Tie" for equal totals.
     */
    function getResult()
        external
        view
        returns (bool isTie, uint256 winnerId, string memory result)
    {
        if (!electionStarted) {
            revert ElectionNotStarted();
        }
        if (block.timestamp < votingDeadline) {
            revert ElectionStillActive(votingDeadline);
        }

        Candidate storage firstCandidate = candidates[1];
        Candidate storage secondCandidate = candidates[2];

        if (firstCandidate.voteCount == secondCandidate.voteCount) {
            return (true, 0, "Tie");
        }

        Candidate storage winner = firstCandidate.voteCount >
            secondCandidate.voteCount
            ? firstCandidate
            : secondCandidate;

        return (false, winner.id, winner.name);
    }

    /**
     * @notice Compares two Solidity strings by hashing their bytes.
     * @param left The first string.
     * @param right The second string.
     * @return True when both strings contain exactly the same bytes.
     */
    function _stringsEqual(
        string memory left,
        string memory right
    ) private pure returns (bool) {
        return keccak256(bytes(left)) == keccak256(bytes(right));
    }
}
