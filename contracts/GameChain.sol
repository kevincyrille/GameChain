
 // SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract GameChain is ERC721Enumerable, Ownable {

    // Constantes du projet
    uint256 public constant MAX_CARDS = 4;
    uint256 public constant LOCK_DURATION = 10 minutes;

    uint256 public nextTokenId = 1;

    // Les quatre niveaux de rarete
    enum Rarity {
        Common,
        Rare,
        Epic,
        Legendary
    }

    // Informations associees a chaque carte
    struct Card {
        string name;
        Rarity rarity;
        uint256 value;
        string imageCID;
        string metadataURI;
        uint256 createdAt;
        uint256 lastTransferAt;
        uint256 lockedUntil;
    }

    mapping(uint256 => Card) private cards;


    // Contraintes temporelles des echanges
    uint256 public constant COOLDOWN_DURATION = 5 minutes;
    uint256 public constant TRADE_DURATION = 24 hours;

    uint256 public nextTradeId = 1;

    // Etats possibles d'une proposition
    enum TradeStatus {
        Pending,
        Accepted,
        Rejected,
        Cancelled,
        Expired
    }

    // Informations d'une proposition d'echange
    struct Trade {
        address proposer;
        address recipient;
        uint256 offeredTokenId;
        uint256 requestedTokenId;
        uint256 offeredVersion;
        uint256 requestedVersion;
        uint256 createdAt;
        uint256 expiresAt;
        TradeStatus status;
    }

    // Stockage des propositions
    mapping(uint256 => Trade) private trades;

    // Cooldown individuel
    mapping(address => uint256) public cooldownUntil;

    // Historique des anciens proprietaires
    mapping(uint256 => address[]) private previousOwners;

    // Nombre de changements de proprietaire
    mapping(uint256 => uint256) public transferVersion;

    // Erreurs liees aux echanges
    error InvalidTrade();
    error NotCardOwner();
    error ValueMismatch();
    error CooldownActive();
    error CardLocked();
    error TradeNotFound();
    error TradeNotPending();
    error TradeExpired();
    error UnauthorizedTradeAction();
    error StaleTrade();

    // Evenements des echanges
    event TradeProposed(
        uint256 indexed tradeId,
        address indexed proposer,
        address indexed recipient,
        uint256 offeredTokenId,
        uint256 requestedTokenId
    );

    event TradeAccepted(uint256 indexed tradeId);
    event TradeRejected(uint256 indexed tradeId);
    event TradeCancelled(uint256 indexed tradeId);


    // Erreurs personnalisees
    error CapacityReached();
    error InvalidMetadata();
    error DirectTransferDisabled();

    // Evenement emis lors de la creation d'une carte
    event CardMinted(
        uint256 indexed tokenId,
        address indexed recipient,
        Rarity rarity,
        uint256 value
    );

    // Initialisation du contrat et de son administrateur
    constructor()
        ERC721("GameChain", "GCH")
        Ownable(msg.sender)
    {}

    // Determination de la valeur selon la rarete
    function valueForRarity(Rarity rarity)
        public
        pure
        returns (uint256)
    {
        if (rarity == Rarity.Common) return 10;
        if (rarity == Rarity.Rare) return 30;
        if (rarity == Rarity.Epic) return 50;

        return 100;
    }

    // Creation et attribution d'une carte
    function mintCard(
        address recipient,
        string calldata cardName,
        Rarity rarity,
        string calldata metadataURI,
        string calldata imageCID
    ) external onlyOwner returns (uint256) {

        if (balanceOf(recipient) >= MAX_CARDS) {
            revert CapacityReached();
        }

        if (
            bytes(cardName).length == 0 ||
            bytes(metadataURI).length == 0 ||
            bytes(imageCID).length == 0
        ) {
            revert InvalidMetadata();
        }

        uint256 tokenId = nextTokenId++;
        uint256 value = valueForRarity(rarity);

        cards[tokenId] = Card({
            name: cardName,
            rarity: rarity,
            value: value,
            imageCID: imageCID,
            metadataURI: metadataURI,
            createdAt: block.timestamp,
            lastTransferAt: block.timestamp,
            lockedUntil: block.timestamp + LOCK_DURATION
        });

        _safeMint(recipient, tokenId);

        emit CardMinted(
            tokenId,
            recipient,
            rarity,
            value
        );

        return tokenId;
    }

    // Consultation des informations d'une carte
    function getCardDetails(uint256 tokenId)
        external
        view
        returns (Card memory)
    {
        _requireOwned(tokenId);
        return cards[tokenId];
    }

    // Recuperation de l'adresse des metadonnees IPFS
    function tokenURI(uint256 tokenId)
        public
        view
        override
        returns (string memory)
    {
        _requireOwned(tokenId);
        return cards[tokenId].metadataURI;
    }

    // Consultation des cartes d'un utilisateur
    function getUserCards(address user)
        external
        view
        returns (uint256[] memory)
    {
        uint256 count = balanceOf(user);
        uint256[] memory result = new uint256[](count);

        for (uint256 i = 0; i < count; i++) {
            result[i] = tokenOfOwnerByIndex(user, i);
        }

        return result;
    }

    // Verification du verrouillage d'une carte
    function isLocked(uint256 tokenId)
        public
        view
        returns (bool)
    {
        _requireOwned(tokenId);
        return block.timestamp < cards[tokenId].lockedUntil;
    }

    // Verification du cooldown d'un utilisateur
    function isOnCooldown(address user)
        public
        view
        returns (bool)
    {
        return block.timestamp < cooldownUntil[user];
    }

    // Consultation des anciens proprietaires
    function getCardHistory(uint256 tokenId)
        external
        view
        returns (address[] memory)
    {
        _requireOwned(tokenId);
        return previousOwners[tokenId];
    }

    // Verification des conditions d'un echange
    function _validateTrade(
        address proposer,
        address recipient,
        uint256 offeredTokenId,
        uint256 requestedTokenId
    ) private view {

        if (
            proposer == recipient ||
            offeredTokenId == requestedTokenId
        ) {
            revert InvalidTrade();
        }

        if (
            ownerOf(offeredTokenId) != proposer ||
            ownerOf(requestedTokenId) != recipient
        ) {
            revert NotCardOwner();
        }

        if (
            cards[offeredTokenId].value !=
            cards[requestedTokenId].value
        ) {
            revert ValueMismatch();
        }

        if (
            isOnCooldown(proposer) ||
            isOnCooldown(recipient)
        ) {
            revert CooldownActive();
        }

        if (
            isLocked(offeredTokenId) ||
            isLocked(requestedTokenId)
        ) {
            revert CardLocked();
        }
    }

    // Creation d'une proposition d'echange
    function proposeTrade(
        uint256 offeredTokenId,
        uint256 requestedTokenId
    ) external returns (uint256) {

        address recipient = ownerOf(requestedTokenId);

        _validateTrade(
            msg.sender,
            recipient,
            offeredTokenId,
            requestedTokenId
        );

        uint256 tradeId = nextTradeId++;

        trades[tradeId] = Trade({
            proposer: msg.sender,
            recipient: recipient,
            offeredTokenId: offeredTokenId,
            requestedTokenId: requestedTokenId,
            offeredVersion: transferVersion[offeredTokenId],
            requestedVersion: transferVersion[requestedTokenId],
            createdAt: block.timestamp,
            expiresAt: block.timestamp + TRADE_DURATION,
            status: TradeStatus.Pending
        });

        emit TradeProposed(
            tradeId,
            msg.sender,
            recipient,
            offeredTokenId,
            requestedTokenId
        );

        return tradeId;
    }

    // Recuperation d'une proposition existante
    function _getTrade(uint256 tradeId)
        private
        view
        returns (Trade storage)
    {
        if (tradeId == 0 || tradeId >= nextTradeId) {
            revert TradeNotFound();
        }

        return trades[tradeId];
    }

    // Consultation publique d'une proposition
    function getTrade(uint256 tradeId)
        external
        view
        returns (Trade memory)
    {
        Trade memory trade = _getTrade(tradeId);

        if (
            trade.status == TradeStatus.Pending &&
            block.timestamp >= trade.expiresAt
        ) {
            trade.status = TradeStatus.Expired;
        }

        return trade;
    }

    // Verification de la validite d'une proposition
    function _requirePending(Trade storage trade)
        private
        view
    {
        if (trade.status != TradeStatus.Pending) {
            revert TradeNotPending();
        }

        if (block.timestamp >= trade.expiresAt) {
            revert TradeExpired();
        }
    }

    // Mise a jour des informations apres un transfert
    function _recordTransfer(
        uint256 tokenId,
        address oldOwner
    ) private {

        previousOwners[tokenId].push(oldOwner);

        cards[tokenId].lastTransferAt = block.timestamp;

        cards[tokenId].lockedUntil =
            block.timestamp + LOCK_DURATION;

        transferVersion[tokenId]++;
    }

    // Acceptation et execution d'un echange
    function acceptTrade(uint256 tradeId) external {

        Trade storage trade = _getTrade(tradeId);

        _requirePending(trade);

        // Seul le destinataire peut accepter
        if (msg.sender != trade.recipient) {
            revert UnauthorizedTradeAction();
        }

        // Invalidation des offres devenues obsoletes
        if (
            transferVersion[trade.offeredTokenId] !=
                trade.offeredVersion ||
            transferVersion[trade.requestedTokenId] !=
                trade.requestedVersion
        ) {
            revert StaleTrade();
        }

        // Nouvelle verification des conditions
        _validateTrade(
            trade.proposer,
            trade.recipient,
            trade.offeredTokenId,
            trade.requestedTokenId
        );

        trade.status = TradeStatus.Accepted;

        // Echange atomique des deux NFT
        super._update(
            trade.recipient,
            trade.offeredTokenId,
            address(0)
        );

        super._update(
            trade.proposer,
            trade.requestedTokenId,
            address(0)
        );

        // Mise a jour de l'historique et du lock
        _recordTransfer(
            trade.offeredTokenId,
            trade.proposer
        );

        _recordTransfer(
            trade.requestedTokenId,
            trade.recipient
        );

        // Application du cooldown aux deux utilisateurs
        cooldownUntil[trade.proposer] =
            block.timestamp + COOLDOWN_DURATION;

        cooldownUntil[trade.recipient] =
            block.timestamp + COOLDOWN_DURATION;

        emit TradeAccepted(tradeId);
    }

    // Refus d'une proposition par le destinataire
    function rejectTrade(uint256 tradeId) external {

        Trade storage trade = _getTrade(tradeId);

        _requirePending(trade);

        if (msg.sender != trade.recipient) {
            revert UnauthorizedTradeAction();
        }

        trade.status = TradeStatus.Rejected;

        emit TradeRejected(tradeId);
    }

    // Annulation d'une proposition par son createur
    function cancelTrade(uint256 tradeId) external {

        Trade storage trade = _getTrade(tradeId);

        _requirePending(trade);

        if (msg.sender != trade.proposer) {
            revert UnauthorizedTradeAction();
        }

        trade.status = TradeStatus.Cancelled;

        emit TradeCancelled(tradeId);
    }

    // Interdiction des transferts directs
    function _update(
        address to,
        uint256 tokenId,
        address auth
    ) internal override returns (address) {

        if (_ownerOf(tokenId) != address(0)) {
            revert DirectTransferDisabled();
        }

        return super._update(to, tokenId, auth);
    }
}
