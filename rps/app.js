let userScore = 0;
let computerScore = 0;

const userScore_span = document.getElementById('user-score');
const computerScore_span = document.getElementById('computer-score');
const scoreBoard_div = document.querySelector('.score-board');
const result_p = document.querySelector('.result > p');

const rock_div = document.getElementById('r');
const paper_div = document.getElementById('p');
const scissors_div = document.getElementById('s');

const contractAddress = "0x54C7666C34d6E93109e873bDCf65F8DcC68fB7Fc";
const contractABI = [
	{
		"inputs": [],
		"name": "fundContract",
		"outputs": [],
		"stateMutability": "payable",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "uint8",
				"name": "_playerChoice",
				"type": "uint8"
			}
		],
		"name": "play",
		"outputs": [
			{
				"internalType": "uint8",
				"name": "",
				"type": "uint8"
			},
			{
				"internalType": "string",
				"name": "",
				"type": "string"
			},
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"stateMutability": "payable",
		"type": "function"
	},
	{
		"inputs": [],
		"stateMutability": "payable",
		"type": "constructor"
	},
	{
		"anonymous": false,
		"inputs": [
			{
				"indexed": true,
				"internalType": "address",
				"name": "player",
				"type": "address"
			},
			{
				"indexed": false,
				"internalType": "uint8",
				"name": "playerChoice",
				"type": "uint8"
			},
			{
				"indexed": false,
				"internalType": "uint8",
				"name": "computerChoice",
				"type": "uint8"
			},
			{
				"indexed": false,
				"internalType": "string",
				"name": "result",
				"type": "string"
			},
			{
				"indexed": false,
				"internalType": "uint256",
				"name": "payout",
				"type": "uint256"
			}
		],
		"name": "GamePlayed",
		"type": "event"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "amount",
				"type": "uint256"
			}
		],
		"name": "withdraw",
		"outputs": [],
		"stateMutability": "nonpayable",
		"type": "function"
	},
	{
		"stateMutability": "payable",
		"type": "receive"
	},
	{
		"inputs": [],
		"name": "getContractBalance",
		"outputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [],
		"name": "minimumBet",
		"outputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [],
		"name": "owner",
		"outputs": [
			{
				"internalType": "address",
				"name": "",
				"type": "address"
			}
		],
		"stateMutability": "view",
		"type": "function"
	}
];

let provider;
let signer;
let contract;

const connectBtn = document.getElementById("connectBtn");

// Connect Wallet
connectBtn.addEventListener("click", async () => {
    if (!window.ethereum) {
        alert("Install MetaMask!");
        return;
    }

    try {
        await window.ethereum.request({ method: "eth_requestAccounts" });

        provider = new ethers.providers.Web3Provider(window.ethereum);
        signer = provider.getSigner();
        contract = new ethers.Contract(contractAddress, contractABI, signer);

        connectBtn.innerText = "Wallet Connected";
        
        const address = await signer.getAddress();
        console.log("Connected:", address);

        contract.removeAllListeners("GamePlayed");
        setupEventListener();

    } catch (error) {
        console.error("Connection error:", error);
    }
});

// Functions 
function convertToWord(move) {
    if (move === 'r' || move === 0) return "Rock";
    if (move === 'p' || move === 1) return "Paper";
    if (move === 's' || move === 2) return "Scissors";
    return "Unknown";
}

function getLocalComputerChoice() {
    const choices = ['r', 'p', 's'];
    return choices[Math.floor(Math.random() * 3)];
}

// обновление UI: вывод текста, изменение счёта, подсветка кнопок (выигрыш / проигрыш)
function updateUI(playerMove, computerMove, resultText) {
    
    // обновляем текст
    result_p.innerHTML = `${convertToWord(playerMove)} (User) vs ${convertToWord(computerMove)} (Сomputer). ${resultText}`;

    // обновляем счет
    const resLower = resultText.toLowerCase();

    // проверяем текст на наличие слов "wins" или "lose"
    if (resLower.includes("player wins") || resLower.includes("you win")) {
        userScore++;
        userScore_span.innerHTML = userScore;
        
        const elementId = (playerMove === 0 || playerMove === 'r') ? 'r' : (playerMove === 1 || playerMove === 'p') ? 'p' : 's';
        
        document.getElementById(elementId).classList.add('green-glow');
        setTimeout(() => document.getElementById(elementId).classList.remove('green-glow'), 500);
    } 
    else if (resLower.includes("computer wins") || resLower.includes("lose")) {
        computerScore++;
        computerScore_span.innerHTML = computerScore;

        const elementId = (playerMove === 0 || playerMove === 'r') ? 'r' : (playerMove === 1 || playerMove === 'p') ? 'p' : 's';
        document.getElementById(elementId).classList.add('red-glow');
        setTimeout(() => document.getElementById(elementId).classList.remove('red-glow'), 500);
    }
    
    //ничья - счет не меняем

}

// Main Game Function
async function game(userChoice) {
    if (contract) {

        result_p.innerHTML = "Confirm the transaction in MetaMask!";

        const choiceNum = (userChoice === 'r') ? 0 : (userChoice === 'p') ? 1 : 2;

        try {
            // отправляем транзакцию
            const tx = await contract.play(choiceNum, {
                value: ethers.utils.parseEther("0.0001")
            });

            result_p.innerHTML = "Transaction sent! Mining...";

            // ждем пока транзакция подтвердится
            const receipt = await tx.wait();
            console.log("Transaction mined:", tx.hash);

            const event = receipt.events.find(event => event.event === 'GamePlayed');

            if (event) {
                const args = event.args;
                const playerMoveNum = Number(args.playerChoice);
                const computerMoveNum = Number(args.computerChoice);
                updateUI(playerMoveNum, computerMoveNum, args.result);
            } else {
                result_p.innerHTML = "Game finished, but event log was not found.";
            }

        } catch (error) {

            console.error("Transaction error:", error);

            if (error.code === 4001) {
                 result_p.innerHTML = "Transaction rejected by user.";
            } else {
                 result_p.innerHTML = "Transaction failed :(";
            }

        }

        return;
    }

    // игра без кошелька
    const computerChoice = getLocalComputerChoice();
    let resultMessage = "";

    if (userChoice + computerChoice === "rs" || userChoice + computerChoice === "pr" || userChoice + computerChoice === "sp") {
        resultMessage = "You win!";
    } 
    else if (userChoice + computerChoice === "rp" || userChoice + computerChoice === "ps" || userChoice + computerChoice === "sr") {
        resultMessage = "You lose :(";
    } 
    else {
        resultMessage = "It's a draw.";
    }

    updateUI(userChoice, computerChoice, resultMessage);
}

if (window.ethereum) {
    window.ethereum.on("chainChanged", () => window.location.reload());
}

function setupEventListener() {
    if (!contract) return;

    contract.on("GamePlayed", async (player, playerMove, computerMove, result) => {
        const userAddr = await signer.getAddress();
        
        if (player.toLowerCase() === userAddr.toLowerCase()) {
            console.log("My game event received (handled via receipt).");
            return;
        }

        console.log(`Other player: ${player} played. Result: ${result}`);
    });
}


function main() {
    rock_div.addEventListener("click", () => game('r'));
    paper_div.addEventListener("click", () => game('p'));
    scissors_div.addEventListener("click", () => game('s'));
}

main();