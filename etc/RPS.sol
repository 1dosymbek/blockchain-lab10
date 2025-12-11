// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract RockPaperScissors {
    address public owner;
    uint256 public minimumBet = 0.0001 ether;
    
    // События для логирования
    event GamePlayed(
        address indexed player,
        uint8 playerChoice,
        uint8 computerChoice,
        string result,
        uint256 payout
    );
    
    constructor() payable {
        owner = msg.sender;
    }
    
    // 0 = Rock, 1 = Paper, 2 = Scissors
    function play(uint8 _playerChoice) public payable returns (uint8, string memory, uint256) {
        require(msg.value >= minimumBet, "Minimum bet is 0.0001 tBNB");
        require(_playerChoice <= 2, "Invalid choice (0=Rock, 1=Paper, 2=Scissors)");
        
        // Генерация выбора компьютера
        uint8 computerChoice = uint8(uint256(keccak256(abi.encodePacked(
            block.timestamp,
            block.prevrandao,
            msg.sender,
            blockhash(block.number - 1)
        ))) % 3);
        
        string memory result;
        uint256 payout = 0;
        
        if (_playerChoice == computerChoice) {
            // Ничья - возврат ставки
            payout = msg.value;
            payable(msg.sender).transfer(payout);
            result = "Draw";
        } else if (
            (_playerChoice == 0 && computerChoice == 2) || // Rock beats Scissors
            (_playerChoice == 1 && computerChoice == 0) || // Paper beats Rock
            (_playerChoice == 2 && computerChoice == 1)    // Scissors beats Paper
        ) {
            // Победа - выплата 1.8x (оставляем 10% комиссию в контракте)
            payout = (msg.value * 18) / 10;
            require(address(this).balance >= payout, "Insufficient contract balance");
            payable(msg.sender).transfer(payout);
            result = "Win";
        } else {
            // Проигрыш - средства остаются в контракте
            result = "Lose";
        }
        
        emit GamePlayed(msg.sender, _playerChoice, computerChoice, result, payout);
        
        return (computerChoice, result, payout);
    }
    
    // Проверка баланса контракта
    function getContractBalance() public view returns (uint256) {
        return address(this).balance;
    }
    
    // Владелец может пополнить контракт
    function fundContract() public payable {
        require(msg.value > 0, "Must send some tBNB");
    }
    
    // Владелец может вывести часть средств (оставив резерв)
    function withdraw(uint256 amount) public {
        require(msg.sender == owner, "Only owner can withdraw");
        require(amount <= address(this).balance, "Insufficient balance");
        payable(owner).transfer(amount);
    }
    
    // Получение средств
    receive() external payable {}
}