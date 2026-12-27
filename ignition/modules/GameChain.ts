
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("GameChainModule", (m) => {

    const gameChain = m.contract("GameChain");

    return { gameChain };

});
