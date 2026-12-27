
import { expect } from "chai";
import { network } from "hardhat";

const { ethers, networkHelpers } = await network.create();

describe("GameChain - Echanges et securite", function () {

    // Simulation de plusieurs utilisateurs et de leurs cartes
    async function deployFixture() {
        const [admin, alice, bob, charlie] =
            await ethers.getSigners();

        const game = await ethers.deployContract("GameChain");

        await game.waitForDeployment();

        await game.mintCard(
            alice.address, "Braizou", 0,
            "ipfs://metadata-test", "image-test"
        );

        await game.mintCard(
            bob.address, "Voltiko", 0,
            "ipfs://metadata-test", "image-test"
        );

        await game.mintCard(
            alice.address, "Mousselin", 0,
            "ipfs://metadata-test", "image-test"
        );

        await game.mintCard(
            bob.address, "Rocaille", 0,
            "ipfs://metadata-test", "image-test"
        );

        await game.mintCard(
            bob.address, "Aquaryx", 1,
            "ipfs://metadata-test", "image-test"
        );

        await game.mintCard(
            charlie.address, "Florinelle", 0,
            "ipfs://metadata-test", "image-test"
        );

        return { game, admin, alice, bob, charlie };
    }

    // Simulation de la fin du verrouillage initial
    async function readyFixture() {
        const data = await deployFixture();

        await networkHelpers.time.increase(600);

        return data;
    }

    // Simulation d'une proposition valide
    async function pendingFixture() {
        const data = await readyFixture();

        await data.game.connect(data.alice)
            .proposeTrade(1, 2);

        return data;
    }

    // Simulation d'un echange accepte
    async function acceptedFixture() {
        const data = await pendingFixture();

        await data.game.connect(data.bob)
            .acceptTrade(1);

        return data;
    }

    // Test 1
    it("Une proposition valide peut etre creee", async function () {
        const { game, alice, bob } =
            await networkHelpers.loadFixture(readyFixture);

        await expect(
            game.connect(alice).proposeTrade(1, 2)
        ).to.emit(game, "TradeProposed")
            .withArgs(1, alice.address, bob.address, 1, 2);

        const trade = await game.getTrade(1);

        expect(trade.proposer).to.equal(alice.address);
        expect(trade.recipient).to.equal(bob.address);
        expect(trade.offeredTokenId).to.equal(1n);
        expect(trade.requestedTokenId).to.equal(2n);
        expect(trade.status).to.equal(0n);

        expect(trade.expiresAt - trade.createdAt)
            .to.equal(86400n);
    });

    // Test 2
    it("Un echange valide transfere les deux cartes",
        async function () {
            const { game, alice, bob } =
                await networkHelpers.loadFixture(pendingFixture);

            await expect(
                game.connect(bob).acceptTrade(1)
            ).to.emit(game, "TradeAccepted");

            expect(await game.ownerOf(1))
                .to.equal(bob.address);

            expect(await game.ownerOf(2))
                .to.equal(alice.address);

            expect(await game.balanceOf(alice.address))
                .to.equal(2n);

            expect(await game.balanceOf(bob.address))
                .to.equal(3n);

            expect((await game.getTrade(1)).status)
                .to.equal(1n);

            expect(Array.from(await game.getCardHistory(1)))
                .to.deep.equal([alice.address]);

            expect(Array.from(await game.getCardHistory(2)))
                .to.deep.equal([bob.address]);

            expect(await game.isLocked(1)).to.equal(true);
            expect(await game.isLocked(2)).to.equal(true);

            const card = await game.getCardDetails(1);

            expect(card.lockedUntil - card.lastTransferAt)
                .to.equal(600n);

            expect(
                await game.cooldownUntil(alice.address)
                - card.lastTransferAt
            ).to.equal(300n);
        }
    );

    // Test 3
    it("Les cartes de valeurs differentes ne sont pas echangeables",
        async function () {
            const { game, alice } =
                await networkHelpers.loadFixture(readyFixture);

            await expect(
                game.connect(alice).proposeTrade(1, 5)
            ).to.be.revertedWithCustomError(
                game, "ValueMismatch"
            );
        }
    );

    // Test 4
    it("Un utilisateur ne peut pas proposer une carte qui ne lui appartient pas",
        async function () {
            const { game, charlie, alice } =
                await networkHelpers.loadFixture(readyFixture);

            await expect(
                game.connect(charlie).proposeTrade(1, 2)
            ).to.be.revertedWithCustomError(
                game, "NotCardOwner"
            );

            await expect(
                game.connect(alice).proposeTrade(1, 3)
            ).to.be.revertedWithCustomError(
                game, "InvalidTrade"
            );
        }
    );

    // Test 5
    it("Une carte initialement verrouillee ne peut pas etre echangee",
        async function () {
            const { game, alice } =
                await networkHelpers.loadFixture(deployFixture);

            await expect(
                game.connect(alice).proposeTrade(1, 2)
            ).to.be.revertedWithCustomError(
                game, "CardLocked"
            );
        }
    );

    // Test 6
    it("Seul le destinataire peut accepter un echange",
        async function () {
            const { game, charlie } =
                await networkHelpers.loadFixture(pendingFixture);

            await expect(
                game.connect(charlie).acceptTrade(1)
            ).to.be.revertedWithCustomError(
                game, "UnauthorizedTradeAction"
            );
        }
    );

    // Test 7
    it("Le destinataire peut refuser une proposition",
        async function () {
            const { game, alice, bob } =
                await networkHelpers.loadFixture(pendingFixture);

            await expect(
                game.connect(alice).rejectTrade(1)
            ).to.be.revertedWithCustomError(
                game, "UnauthorizedTradeAction"
            );

            await game.connect(bob).rejectTrade(1);

            expect((await game.getTrade(1)).status)
                .to.equal(2n);

            await expect(
                game.connect(bob).acceptTrade(1)
            ).to.be.revertedWithCustomError(
                game, "TradeNotPending"
            );

            expect(await game.isOnCooldown(bob.address))
                .to.equal(false);
        }
    );

    // Test 8
    it("Le createur peut annuler une proposition",
        async function () {
            const { game, alice, bob } =
                await networkHelpers.loadFixture(pendingFixture);

            await expect(
                game.connect(bob).cancelTrade(1)
            ).to.be.revertedWithCustomError(
                game, "UnauthorizedTradeAction"
            );

            await game.connect(alice).cancelTrade(1);

            expect((await game.getTrade(1)).status)
                .to.equal(3n);

            await expect(
                game.connect(bob).acceptTrade(1)
            ).to.be.revertedWithCustomError(
                game, "TradeNotPending"
            );
        }
    );

    // Test 9
    it("Une proposition expire apres 24 heures",
        async function () {
            const { game, bob } =
                await networkHelpers.loadFixture(pendingFixture);

            const trade = await game.getTrade(1);

            await networkHelpers.time.increaseTo(
                Number(trade.expiresAt)
            );

            expect((await game.getTrade(1)).status)
                .to.equal(4n);

            await expect(
                game.connect(bob).acceptTrade(1)
            ).to.be.revertedWithCustomError(
                game, "TradeExpired"
            );
        }
    );

    // Test 10
    it("Une proposition reste valide juste avant son expiration",
        async function () {
            const { game, bob } =
                await networkHelpers.loadFixture(pendingFixture);

            const trade = await game.getTrade(1);

            await networkHelpers.time.setNextBlockTimestamp(
                Number(trade.expiresAt) - 1
            );

            await game.connect(bob).acceptTrade(
                1, { gasLimit: 1000000 }
            );

            expect((await game.getTrade(1)).status)
                .to.equal(1n);
        }
    );

    // Test 11
    it("Un echange ne peut pas etre accepte deux fois",
        async function () {
            const { game, bob } =
                await networkHelpers.loadFixture(acceptedFixture);

            await expect(
                game.connect(bob).acceptTrade(1)
            ).to.be.revertedWithCustomError(
                game, "TradeNotPending"
            );
        }
    );

    // Test 12
    it("Le cooldown de cinq minutes est applique aux deux participants",
        async function () {
            const { game, alice, bob, charlie } =
                await networkHelpers.loadFixture(acceptedFixture);

            expect(await game.isOnCooldown(alice.address))
                .to.equal(true);

            expect(await game.isOnCooldown(bob.address))
                .to.equal(true);

            await expect(
                game.connect(alice).proposeTrade(3, 4)
            ).to.be.revertedWithCustomError(
                game, "CooldownActive"
            );

            await expect(
                game.connect(charlie).proposeTrade(6, 4)
            ).to.be.revertedWithCustomError(
                game, "CooldownActive"
            );

            const end = await game.cooldownUntil(alice.address);

            await networkHelpers.time.increaseTo(
                Number(end) - 1
            );

            expect(await game.isOnCooldown(alice.address))
                .to.equal(true);

            await networkHelpers.time.increaseTo(Number(end));

            expect(await game.isOnCooldown(alice.address))
                .to.equal(false);

            expect(await game.isOnCooldown(bob.address))
                .to.equal(false);

            await game.connect(alice).proposeTrade(3, 4);
        }
    );

    // Test 13
    it("Une carte recue reste verrouillee apres la fin du cooldown",
        async function () {
            const { game, alice } =
                await networkHelpers.loadFixture(acceptedFixture);

            await networkHelpers.time.increase(300);

            expect(await game.isOnCooldown(alice.address))
                .to.equal(false);

            await expect(
                game.connect(alice).proposeTrade(2, 1)
            ).to.be.revertedWithCustomError(
                game, "CardLocked"
            );

            const card = await game.getCardDetails(2);

            await networkHelpers.time.increaseTo(
                Number(card.lockedUntil) - 1
            );

            expect(await game.isLocked(2)).to.equal(true);

            await networkHelpers.time.increaseTo(
                Number(card.lockedUntil)
            );

            expect(await game.isLocked(2)).to.equal(false);

            await game.connect(alice).proposeTrade(2, 1);
        }
    );

    // Test 14
    it("Une ancienne offre ne peut pas transferer une carte deja echangee",
        async function () {
            const { game, alice, bob } =
                await networkHelpers.loadFixture(readyFixture);

            await game.connect(alice).proposeTrade(1, 2);
            await game.connect(alice).proposeTrade(1, 4);

            await game.connect(bob).acceptTrade(1);

            await expect(
                game.connect(bob).acceptTrade(2)
            ).to.be.revertedWithCustomError(
                game, "StaleTrade"
            );

            expect(await game.ownerOf(1))
                .to.equal(bob.address);

            expect(await game.ownerOf(4))
                .to.equal(bob.address);
        }
    );

    // Test 15
    it("Les conditions temporelles sont reverifiees a l'acceptation",
        async function () {
            const { game, alice, bob } =
                await networkHelpers.loadFixture(readyFixture);

            await game.connect(alice).proposeTrade(1, 2);
            await game.connect(alice).proposeTrade(3, 4);

            await game.connect(bob).acceptTrade(1);

            await expect(
                game.connect(bob).acceptTrade(2)
            ).to.be.revertedWithCustomError(
                game, "CooldownActive"
            );

            expect(await game.ownerOf(3))
                .to.equal(alice.address);

            expect(await game.ownerOf(4))
                .to.equal(bob.address);

            await networkHelpers.time.increase(300);

            await game.connect(bob).acceptTrade(2);

            expect(await game.ownerOf(3))
                .to.equal(bob.address);
        }
    );

    // Test 16
    it("Deux utilisateurs ayant quatre cartes peuvent echanger",
        async function () {
            const { game, alice, bob } =
                await networkHelpers.loadFixture(readyFixture);

            await game.mintCard(
                alice.address, "Carte A", 0,
                "ipfs://metadata-test", "image-test"
            );

            await game.mintCard(
                alice.address, "Carte B", 0,
                "ipfs://metadata-test", "image-test"
            );

            await game.mintCard(
                bob.address, "Carte C", 0,
                "ipfs://metadata-test", "image-test"
            );

            await game.connect(alice).proposeTrade(1, 2);
            await game.connect(bob).acceptTrade(1);

            expect(await game.balanceOf(alice.address))
                .to.equal(4n);

            expect(await game.balanceOf(bob.address))
                .to.equal(4n);
        }
    );

    // Test 17
    it("Les transferts directs et les autorisations ne contournent pas les regles",
        async function () {
            const { game, alice, bob, charlie } =
                await networkHelpers.loadFixture(readyFixture);

            await game.connect(alice).approve(charlie.address, 1);

            await expect(
                game.connect(charlie).transferFrom(
                    alice.address, bob.address, 1
                )
            ).to.be.revertedWithCustomError(
                game, "DirectTransferDisabled"
            );

            await expect(
                game.connect(alice)[
                    "safeTransferFrom(address,address,uint256)"
                ](alice.address, bob.address, 1)
            ).to.be.revertedWithCustomError(
                game, "DirectTransferDisabled"
            );

            await expect(
                game.connect(alice)[
                    "safeTransferFrom(address,address,uint256,bytes)"
                ](alice.address, bob.address, 1, "0x")
            ).to.be.revertedWithCustomError(
                game, "DirectTransferDisabled"
            );
        }
    );

    // Test 18
    it("L'historique conserve plusieurs proprietaires successifs",
        async function () {
            const { game, alice, bob } =
                await networkHelpers.loadFixture(acceptedFixture);

            const cardBefore = await game.getCardDetails(1);

            await networkHelpers.time.increase(600);

            await game.connect(alice).proposeTrade(2, 1);
            await game.connect(bob).acceptTrade(2);

            const history = await game.getCardHistory(1);

            expect(Array.from(history))
                .to.deep.equal([alice.address, bob.address]);

            expect(await game.ownerOf(1))
                .to.equal(alice.address);

            const cardAfter = await game.getCardDetails(1);

            expect(cardAfter.createdAt)
                .to.equal(cardBefore.createdAt);

            expect(cardAfter.lastTransferAt)
                .to.be.greaterThan(cardBefore.lastTransferAt);
        }
    );

    // Test 19
    it("Une proposition inexistante ne peut pas etre acceptee",
        async function () {
            const { game, alice } =
                await networkHelpers.loadFixture(readyFixture);

            await expect(
                game.connect(alice).acceptTrade(999)
            ).to.be.revertedWithCustomError(
                game, "TradeNotFound"
            );
        }
    );
});
