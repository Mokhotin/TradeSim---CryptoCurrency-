const addMoneyInput = document.getElementById("add-money");
const resetCryptoButton = document.getElementById("reset-assets");
const updateCryptoButton = document.getElementById("update-crypto");
const cryptoBalanceElement = document.getElementById("balance");
const dynamicCryptoContent = document.getElementById("dynamic-crypto-content");
const cryptoSelect = document.getElementById("crypto-select");
const buyCryptoInput = document.getElementById("buy-crypto");
const sellCryptoInput = document.getElementById("sell-crypto");
const buyingListTableBody = document.querySelector("#buying-list-table tbody");

let balance = 0; // User's balance
const portfolio = {}; // Track owned cryptocurrencies

// Update the balance display
function updateCryptoAccount() {
  cryptoBalanceElement.textContent = balance.toFixed(2);
}

// Reset the balance and portfolio
function resetCryptoAccount() {
  balance = 0;
  for (let key in portfolio) {
    delete portfolio[key];
  }
  updateCryptoAccount();
  renderPortfolio(); // Clear portfolio display
}

// Add funds to the account
function addCryptoAccount() {
  const deposit = parseFloat(addMoneyInput.value) || 0;

  if (deposit <= 0) {
    alert("Please enter a valid amount to deposit");
    return;
  }

  balance += deposit;
  addMoneyInput.value = "";
  updateCryptoAccount();
  toggleInputs(); // Re-enable inputs
}

async function fetchCryptoList() {
  const apiUrl = `/`;

  try {
    const response = await fetch(apiUrl);

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const data = await response.json();

    if (!Array.isArray(data) || data.length === 0) {
      throw new Error("No cryptocurrency data found.");
    }

    return data;
  } catch (error) {
    console.error("Error fetching cryptocurrency list:", error);
    dynamicCryptoContent.innerHTML =
      "<p>Error retrieving cryptocurrency data. Please try again later.</p>";
    return [];
  }
}

// Render the cryptocurrency list in a table
async function renderCryptoList() {
  const cryptoList = await fetchCryptoList();

  if (cryptoList.length === 0) {
    dynamicCryptoContent.innerHTML =
      "<p>Error retrieving cryptocurrency data. Please try again later.</p>";
    return;
  }

  // Create a table with the data
  let html = `
    <table class="crypto-table">
      <thead>
        <tr>
          <th>#</th>
          <th>Icon</th>
          <th>Name</th>
          <th>Price (USD)</th>
        </tr>
      </thead>
      <tbody>
  `;

  cryptoList.forEach((crypto, index) => {
    html += `
      <tr>
        <td>${index + 1}</td>
        <td><img src="${crypto.image}" alt="${crypto.name} Icon" class="crypto-icon"></td>
        <td>${crypto.name} (${crypto.symbol.toUpperCase()})</td>
        <td>$${crypto.current_price.toFixed(2)}</td>
      </tr>
    `;
  });

  html += `
      </tbody>
    </table>
  `;

  dynamicCryptoContent.innerHTML = html;
}

// Populate the cryptocurrency dropdown
async function populateCryptoDropdown() {
  const cryptoList = await fetchCryptoList();
  if (cryptoList.length === 0) {
    console.error("Unable to fetch cryptocurrencies for the dropdown.");
    return;
  }

  cryptoSelect.innerHTML = '<option value="" disabled selected>Select a cryptocurrency</option>';

  cryptoList.forEach((crypto) => {
    const option = document.createElement("option");
    option.value = crypto.id; // Use the CoinGecko ID as the value
    option.textContent = `${crypto.name} (${crypto.symbol.toUpperCase()})`;
    cryptoSelect.appendChild(option);
  });
}

// Disable or enable inputs based on the current action
function toggleInputs() {
  const depositValue = addMoneyInput.value.trim();
  const buyValue = buyCryptoInput.value.trim();
  const sellValue = sellCryptoInput.value.trim();

  // Disable all other inputs based on the active one
  if (depositValue) {
    // If deposit is active
    buyCryptoInput.disabled = true;
    sellCryptoInput.disabled = true;
    cryptoSelect.disabled = true;
    updateCryptoButton.disabled = false; // Allow only update
  } else if (buyValue) {
    // If buy is active
    addMoneyInput.disabled = true;
    sellCryptoInput.disabled = true;
    cryptoSelect.disabled = false;
    updateCryptoButton.disabled = false; // Allow only update
  } else if (sellValue) {
    // If sell is active
    addMoneyInput.disabled = true;
    buyCryptoInput.disabled = true;
    cryptoSelect.disabled = false;
    updateCryptoButton.disabled = false; // Allow only update
  } else {
    // Re-enable all inputs if none are active
    addMoneyInput.disabled = false;
    buyCryptoInput.disabled = false;
    sellCryptoInput.disabled = false;
    cryptoSelect.disabled = false;
    updateCryptoButton.disabled = true; // Disable update button
  }
}

// Buy cryptocurrency
async function buyCrypto() {
  const cryptoId = cryptoSelect.value;
  const quantity = parseFloat(buyCryptoInput.value) || 0;

  if (!cryptoId) {
    alert("Please select a cryptocurrency to buy.");
    return;
  }

  if (quantity <= 0) {
    alert("Please enter a valid quantity to buy.");
    return;
  }

  const cryptoList = await fetchCryptoList();
  const crypto = cryptoList.find((c) => c.id === cryptoId);
  if (!crypto) {
    alert("Error: Cryptocurrency not found.");
    return;
  }

  const cost = crypto.current_price * quantity;

  if (balance >= cost) {
    balance -= cost;
    portfolio[cryptoId] = (portfolio[cryptoId] || 0) + quantity;
    updateCryptoAccount();
    renderPortfolio();
    alert(`Successfully bought ${quantity} ${crypto.name}.`);
  } else {
    alert("Insufficient balance to buy cryptocurrency.");
  }

  buyCryptoInput.value = "";
  toggleInputs(); // Re-enable inputs
}

// Sell cryptocurrency
async function sellCrypto() {
  const cryptoId = cryptoSelect.value;
  const quantity = parseFloat(sellCryptoInput.value) || 0;

  if (!cryptoId) {
    alert("Please select a cryptocurrency to sell.");
    return;
  }

  if (quantity <= 0) {
    alert("Please enter a valid quantity to sell.");
    return;
  }

  if (!portfolio[cryptoId] || portfolio[cryptoId] < quantity) {
    alert("You do not own enough of this cryptocurrency to sell.");
    return;
  }

  const cryptoList = await fetchCryptoList();
  const crypto = cryptoList.find((c) => c.id === cryptoId);
  if (!crypto) {
    alert("Error: Cryptocurrency not found.");
    return;
  }

  const earnings = crypto.current_price * quantity;

  portfolio[cryptoId] -= quantity;
  if (portfolio[cryptoId] === 0) {
    delete portfolio[cryptoId]; // Remove entry if quantity is 0
  }
  balance += earnings;
  updateCryptoAccount();
  renderPortfolio();
  alert(`Successfully sold ${quantity} ${crypto.name}.`);

  sellCryptoInput.value = "";
  toggleInputs(); // Re-enable inputs
}

// Render the portfolio in the buying list table
async function renderPortfolio() {
  buyingListTableBody.innerHTML = ""; // Clear current portfolio display
  const cryptoList = await fetchCryptoList();

  Object.keys(portfolio).forEach((cryptoId, index) => {
    const crypto = cryptoList.find((c) => c.id === cryptoId);
    if (crypto) {
      const totalSpent = portfolio[cryptoId] * crypto.current_price;

      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${index + 1}</td>
        <td>${crypto.name} (${crypto.symbol.toUpperCase()})</td>
        <td>${portfolio[cryptoId]}</td>
        <td>$${totalSpent.toFixed(2)}</td>
      `;
      buyingListTableBody.appendChild(row);
    }
  });

  if (Object.keys(portfolio).length === 0) {
    buyingListTableBody.innerHTML = `
      <tr>
        <td colspan="4" style="text-align: center;">No cryptocurrencies owned yet.</td>
      </tr>
    `;
  }
}

// Initialize the app
populateCryptoDropdown();
renderCryptoList();
updateCryptoAccount();

// Add event listeners
resetCryptoButton.addEventListener("click", resetCryptoAccount);
updateCryptoButton.addEventListener("click", () => {
  if (addMoneyInput.value) {
    addCryptoAccount();
  } else if (buyCryptoInput.value) {
    buyCrypto();
  } else if (sellCryptoInput.value) {
    sellCrypto();
  }
});
addMoneyInput.addEventListener("input", toggleInputs);
buyCryptoInput.addEventListener("input", toggleInputs);
sellCryptoInput.addEventListener("input", toggleInputs);
