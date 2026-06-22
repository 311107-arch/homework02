// 請替換成你部署完 GAS 得到的網頁應用程式網址
const GAS_URL = "https://script.google.com/macros/s/XXXXXX/exec"; 

let currentRate = 1; // 預設匯率（台幣對台幣為 1）

// 1. 呼叫第三方 API 自動獲取即時匯率
async function fetchExchangeRate() {
  const currency = document.getElementById('currency').value;
  
  if (currency === "TWD") {
    currentRate = 1;
    document.getElementById('resultBox').style.display = "none";
    calculateTWD();
    return;
  }

  try {
    // 呼叫免費的匯率 API (以台幣 TWD 為基底)
    const response = await fetch(`https://open.er-api.com/v6/latest/TWD`);
    const data = await response.json();
    
    if (data.result === "success") {
      // 該 API 回傳的是 1 台幣等於多少外幣，所以我們要倒數回來得到「1外幣等於多少台幣」
      const rateToTWD = 1 / data.rates[currency];
      currentRate = rateToTWD.toFixed(4); // 四捨五入到小數點後四位
      
      // 自動填入前端欄位並顯示
      document.getElementById('lblCurrency').innerText = currency;
      document.getElementById('exchangeRate').innerText = currentRate;
      document.getElementById('resultBox').style.display = "block";
      
      calculateTWD(); // 重新計算台幣
    }
  } catch (error) {
    console.error("匯率 API 介接失敗:", error);
    alert("無法取得即時匯率，請檢查網路連線。");
  }
}

// 2. 自動計算轉換後的台幣金額
function calculateTWD() {
  const amount = parseFloat(document.getElementById('amount').value) || 0;
  const twdTotal = Math.round(amount * currentRate); // 取整數
  document.getElementById('twdAmount').innerText = twdTotal;
}

// 3. 透過 GAS 將整筆資料存入 Google 試算表
async function submitExpense() {
  const item = document.getElementById('itemName').value;
  const category = document.getElementById('category').value;
  const currency = document.getElementById('currency').value;
  const amount = parseFloat(document.getElementById('amount').value) || 0;
  const twdAmount = Math.round(amount * currentRate);

  if (!item || amount <= 0) {
    alert("請填寫正確的消費項目與金額！");
    return;
  }

  const payload = {
    item: item,
    category: category,
    currency: currency,
    amount: amount,
    rate: currentRate,
    twdAmount: twdAmount
  };

  try {
    const btn = document.querySelector('button');
    btn.innerText = "⏳ 雲端同步中...";
    btn.disabled = true;

    // 將資料用 POST 傳送至 GAS
    const response = await fetch(GAS_URL, {
      method: "POST",
      body: JSON.stringify(payload),
      headers: {
        "Content-Type": "text/plain;charset=utf-8" // 避免瀏覽器 CORS 預檢失敗的常用技巧
      }
    });

    const result = await response.json();
    if (result.status === "success") {
      alert("🎉 資料已成功寫入 Google 試算表！");
      // 清空輸入欄位
      document.getElementById('itemName').value = "";
      document.getElementById('amount').value = "";
      document.getElementById('resultBox').style.display = "none";
    }
  } catch (error) {
    console.error("儲存失敗:", error);
    alert("同步失敗，請檢查 GAS 權限設定。");
  } finally {
    const btn = document.querySelector('button');
    btn.innerText = "💾 一鍵存入雲端試算表";
    btn.disabled = false;
  }
}
