// ========= CONFIG: paste your deployed CONTRACT address here (NOT your wallet address) =========
const contractAddress = "PASTE_CONTRACT_ADDRESS_HERE";
const SEPOLIA_CHAIN_ID = 11155111n;

const contractABI = [
  "function issueCertificate(string certificateId, string studentName, string courseName, uint256 issueDate)",
  "function revokeCertificate(string certificateId)",
  "function isOwner(address account) view returns (bool)",
  "function owner() view returns (address)",
  "function totalCertificates() view returns (uint256)",
  "function verifyCertificate(string certificateId) view returns (string studentName, string courseName, uint256 issueDate, address issuer, bool exists, bool revoked)",
  "event CertificateIssued(string certificateId, string studentName, string courseName, address issuer)",
  "event CertificateRevoked(string certificateId, address issuer)"
];
// ================================================================================================

let provider, signer, contract;

const connectBtn = document.getElementById("connectBtn");
const issueBtn = document.getElementById("issueBtn");
const verifyBtn = document.getElementById("verifyBtn");

connectBtn.addEventListener("click", connectWallet);
issueBtn.addEventListener("click", issueCertificate);
verifyBtn.addEventListener("click", verifyCertificate);

function readError(e) {
  console.error(e);
  const inner = e.info?.error?.message || e.error?.message || e.data?.message || "";
  if (e.code === "ACTION_REJECTED" || e.code === 4001) return "You rejected the request in MetaMask.";
  if (e.code === "INSUFFICIENT_FUNDS") return "Not enough Sepolia ETH to pay gas. Use the faucet.";
  if (e.code === "BAD_DATA") return "No matching contract at this address on Sepolia.";
  return inner || e.reason || e.shortMessage || e.message;
}

async function connectWallet() {
  try {
    if (!window.ethereum) { alert("MetaMask is not installed. Please install MetaMask."); return; }
    if (!ethers.isAddress(contractAddress)) {
      alert("Paste your deployed CONTRACT address into contractAddress at the top of app.js.");
      return;
    }
    provider = new ethers.BrowserProvider(window.ethereum);
    await provider.send("eth_requestAccounts", []);

    let network = await provider.getNetwork();
    if (network.chainId !== SEPOLIA_CHAIN_ID) {
      try {
        await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: "0xaa36a7" }] });
        provider = new ethers.BrowserProvider(window.ethereum);
        network = await provider.getNetwork();
      } catch (_) {}
      if (network.chainId !== SEPOLIA_CHAIN_ID) { alert("Please switch MetaMask to Ethereum Sepolia."); return; }
    }

    // A wallet address has no code; a contract address does.
    if ((await provider.getCode(contractAddress)) === "0x") {
      alert("No contract at this address on Sepolia. You may have pasted your wallet address. Copy the contract address from Remix (Deployed Contracts).");
      return;
    }

    signer = await provider.getSigner();
    contract = new ethers.Contract(contractAddress, contractABI, signer);
    document.getElementById("walletStatus").textContent = "Connected: " + (await signer.getAddress());
    connectBtn.textContent = "Wallet Connected";
  } catch (error) { alert(readError(error)); }
}

if (window.ethereum) {
  window.ethereum.on("accountsChanged", () => window.location.reload());
  window.ethereum.on("chainChanged", () => window.location.reload());
}

async function issueCertificate() {
  const status = document.getElementById("issueStatus");
  try {
    if (!contract) { alert("Please connect MetaMask first."); return; }
    const studentName = document.getElementById("studentName").value.trim();
    const course = document.getElementById("course").value.trim();
    const certificateId = document.getElementById("certificateId").value.trim();
    if (!studentName || !course || !certificateId) { alert("Please fill in all certificate details."); return; }

    const me = await signer.getAddress();
    if (!(await contract.isOwner(me))) {
      status.textContent = "This wallet is not the contract owner. Use the wallet that deployed the contract.";
      return;
    }
    issueBtn.disabled = true;
    status.textContent = "Waiting for MetaMask confirmation...";
    const issueDate = Math.floor(Date.now() / 1000);
    const tx = await contract.issueCertificate(certificateId, studentName, course, issueDate);
    status.textContent = "Transaction submitted. Waiting for confirmation...";
    await tx.wait();
    status.textContent = "Certificate issued successfully!";
  } catch (error) { status.textContent = readError(error); }
  finally { issueBtn.disabled = false; }
}

async function verifyCertificate() {
  const result = document.getElementById("result");
  try {
    if (!contract) { alert("Please connect MetaMask first."); return; }
    const certificateId = document.getElementById("verifyId").value.trim();
    if (!certificateId) { alert("Enter a certificate ID."); return; }

    const cert = await contract.verifyCertificate(certificateId);
    const [studentName, course, issueDate, issuer, exists, revoked] = [cert[0], cert[1], Number(cert[2]), cert[3], cert[4], cert[5]];
    if (!exists) { result.textContent = "Certificate not found."; return; }

    result.innerHTML = `
      <h3>${revoked ? "Certificate Revoked" : "Certificate Verified"}</h3>
      <p><strong>Student:</strong> ${escapeHTML(studentName)}</p>
      <p><strong>Course:</strong> ${escapeHTML(course)}</p>
      <p><strong>Certificate ID:</strong> ${escapeHTML(certificateId)}</p>
      <p><strong>Issued:</strong> ${escapeHTML(new Date(issueDate * 1000).toLocaleString())}</p>
      <p><strong>Issuer:</strong> ${escapeHTML(issuer)}</p>
      <p><strong>Status:</strong> ${revoked ? "Revoked" : "Active"}</p>`;
  } catch (error) { result.textContent = "Could not verify: " + readError(error); }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
