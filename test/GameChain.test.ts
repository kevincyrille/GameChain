
import { expect } from "chai";
import { network } from "hardhat";

const { ethers, networkHelpers } = await network.create();

describe("GameChain - Creation et possession", function () {

    async function deployGameChainFixture() {
        const [admin, alice, bob] = await ethers.getSigners();

        const game = await ethers.deployContract("GameChain");

        await game.waitForDeployment();

        return { game, admin, alice, bob };
    }

    // Test 1 : verification de l'administrateur
    it("Le createur du contrat est administrateur", async function () {
        const { game, admin } =
            await networkHelpers.loadFixture(deployGameChainFixture);

        expect(await game.owner()).to.equal(admin.address);
    });

    // Test 2 : creation et attribution d'une carte
    it("L'administrateur peut creer une carte NFT", async function () {
        const { game, alice } =
            await networkHelpers.loadFixture(deployGameChainFixture);

        await game.mintCard(
            alice.address,
            "Braizou",
            0,
            "ipfs://metadata-test",
            "image-test"
        );

        expect(await game.ownerOf(1)).to.equal(alice.address);
        expect(await game.balanceOf(alice.address)).to.equal(1n);

        const card = await game.getCardDetails(1);

        expect(card.name).to.equal("Braizou");
        expect(card.rarity).to.equal(0n);
        expect(card.value).to.equal(10n);

        expect(await game.tokenURI(1))
            .to.equal("ipfs://metadata-test");

        const collection = await game.getUserCards(alice.address);

        expect(Array.from(collection)).to.deep.equal([1n]);
    });

    // Test 3 : verification des valeurs
    it("Les quatre raretes ont les bonnes valeurs", async function () {
        const { game } =
            await networkHelpers.loadFixture(deployGameChainFixture);

        expect(await game.valueForRarity(0)).to.equal(10n);
        expect(await game.valueForRarity(1)).to.equal(30n);
        expect(await game.valueForRarity(2)).to.equal(50n);
        expect(await game.valueForRarity(3)).to.equal(100n);
    });

    // Test 4 : creation non autorisee
    it("Un utilisateur ne peut pas creer de carte", async function () {
        const { game, alice } =
            await networkHelpers.loadFixture(deployGameChainFixture);

        await expect(
            game.connect(alice).mintCard(
                alice.address,
                "Braizou",
                0,
                "ipfs://metadata-test",
                "image-test"
            )
        ).to.be.revertedWithCustomError(
            game,
            "OwnableUnauthorizedAccount"
        );
    });

    // Test 5 : limite de possession
    it("Un utilisateur ne peut pas posseder plus de quatre cartes",
        async function () {
            const { game, alice } =
                await networkHelpers.loadFixture(deployGameChainFixture);

            for (let i = 0; i < 4; i++) {
                await game.mintCard(
                    alice.address,
                    "Carte " + i,
                    0,
                    "ipfs://metadata-test",
                    "image-test"
                );
            }

            expect(await game.balanceOf(alice.address))
                .to.equal(4n);

            await expect(
                game.mintCard(
                    alice.address,
                    "Cinquieme carte",
                    0,
                    "ipfs://metadata-test",
                    "image-test"
                )
            ).to.be.revertedWithCustomError(
                game,
                "CapacityReached"
            );
        }
    );

    // Test 6 : metadonnees manquantes
    it("Une carte avec des metadonnees vides est refusee",
        async function () {
            const { game, alice } =
                await networkHelpers.loadFixture(deployGameChainFixture);

            await expect(
                game.mintCard(
                    alice.address,
                    "Braizou",
                    0,
                    "",
                    "image-test"
                )
            ).to.be.revertedWithCustomError(
                game,
                "InvalidMetadata"
            );
        }
    );

    // Test 7 : verrouillage de dix minutes
    it("Une nouvelle carte est verrouillee pendant dix minutes",
        async function () {
            const { game, alice } =
                await networkHelpers.loadFixture(deployGameChainFixture);

            await game.mintCard(
                alice.address,
                "Braizou",
                0,
                "ipfs://metadata-test",
                "image-test"
            );

            const card = await game.getCardDetails(1);

            expect(await game.isLocked(1)).to.equal(true);

            expect(card.lockedUntil - card.createdAt)
                .to.equal(600n);

            await networkHelpers.time.increaseTo(
                Number(card.lockedUntil) - 1
            );

            expect(await game.isLocked(1)).to.equal(true);

            await networkHelpers.time.increaseTo(
                Number(card.lockedUntil)
            );

            expect(await game.isLocked(1)).to.equal(false);
        }
    );

    // Test 8 : interdiction des transferts directs
    it("Un utilisateur ne peut pas transferer directement sa carte",
        async function () {
            const { game, alice, bob } =
                await networkHelpers.loadFixture(deployGameChainFixture);

            await game.mintCard(
                alice.address,
                "Braizou",
                0,
                "ipfs://metadata-test",
                "image-test"
            );

            await expect(
                game.connect(alice).transferFrom(
                    alice.address,
                    bob.address,
                    1
                )
            ).to.be.revertedWithCustomError(
                game,
                "DirectTransferDisabled"
            );
        }
    );
});
