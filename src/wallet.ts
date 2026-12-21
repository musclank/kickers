type Eip1193Provider = {
  request(args: { method: string; params?: unknown[] | object }): Promise<unknown>;
  on?(event: string, listener: (...args: unknown[]) => void): void;
  removeListener?(event: string, listener: (...args: unknown[]) => void): void;
};
declare global {
  interface Window {
    ethereum?: Eip1193Provider & { providers?: Eip1193Provider[] };
  }
}
const CHAIN_ID = '0x1237';
const CHAIN = {
  chainId: CHAIN_ID,
  chainName: 'Robinhood Chain',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: ['https://rpc.mainnet.chain.robinhood.com'],
  blockExplorerUrls: ['https://robinhoodchain.blockscout.com']
};
const button = document.querySelector<HTMLButtonElement>('#wallet-connect');
const status = document.querySelector<HTMLElement>('#wallet-status');
const network = document.querySelector<HTMLElement>('#wallet-network');
if (button && status && network) {
  let provider: Eip1193Provider | undefined;
  let account: string | null = null;
  let busy = false;
  const shortAddress = (address: string) => address.slice(0, 6) + '…' + address.slice(-4);
  const setStatus = (message: string, connected = false) => {
    status.textContent = message;
    status.dataset.connected = String(connected);
  };
  const setBusy = (value: boolean) => {
    busy = value;
    button.disabled = value;\n    providerPicker.disabled = value || Boolean(account);
    button.textContent = value ? 'CONNECTING…' : account ? shortAddress(account) : 'CONNECT WALLET';
  };
  const providerPicker = document.createElement('select');
  providerPicker.className = 'wallet-provider-select';
  providerPicker.setAttribute('aria-label', 'Choose injected wallet');
  const getProviders = (): Eip1193Provider[] => {
    const injected = window.ethereum;
    const candidates = injected?.providers?.length ? injected.providers : injected ? [injected] : [];
    return [...new Set(candidates)];
  };
  const availableProviders = getProviders();
  if (availableProviders.length > 1) {
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'SELECT WALLET';
    placeholder.disabled = true;
    placeholder.selected = true;
    providerPicker.append(placeholder);
    availableProviders.forEach((_, index) => {
      const option = document.createElement('option');
      option.value = String(index);
      option.textContent = 'INJECTED WALLET ' + (index + 1);
      providerPicker.append(option);
    });
    button.parentElement?.insertBefore(providerPicker, button);
  } else {
    providerPicker.hidden = true;
  }
  const getSelectedProvider = () => {
    if (availableProviders.length <= 1) return availableProviders[0];
    const index = Number(providerPicker.value);
    return providerPicker.value === '' ? undefined : availableProviders[index];
  };
  const switchToRobinhood = async () => {
    if (!provider) throw new Error('Wallet provider is unavailable.');
    try {
      await provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: CHAIN_ID }] });
    } catch (switchError) {
      const code = (switchError as { code?: number })?.code;
      if (code !== 4902) throw switchError;
      await provider.request({ method: 'wallet_addEthereumChain', params: [CHAIN] });
      await provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: CHAIN_ID }] });
    }
    const chain = await provider.request({ method: 'eth_chainId' }) as string;
    if (chain?.toLowerCase() !== CHAIN_ID) throw new Error('Wallet did not switch to Robinhood Chain.');
  };
  const refreshNetwork = async () => {
    if (!provider) return;
    const chain = await provider.request({ method: 'eth_chainId' }) as string;
    const isRobinhood = chain?.toLowerCase() === CHAIN_ID;
    network.textContent = isRobinhood ? 'ROBINHOOD CHAIN' : 'WRONG NETWORK';
    network.dataset.connected = String(isRobinhood);
    if (!isRobinhood) setStatus('Switch to Robinhood Chain to continue.', false);
    else if (account) setStatus(shortAddress(account), true);
  };
  const onAccountsChanged = (accounts: unknown) => {
    const list = Array.isArray(accounts) ? accounts as string[] : [];
    account = list[0] ?? null;
    setBusy(false);
    if (account) {
      setStatus(shortAddress(account), true);
      button.textContent = shortAddress(account);
      void refreshNetwork().catch(() => setStatus('Wallet connected; network status unavailable.'));
    } else {
      setStatus('Wallet not connected.');
      network.textContent = 'ROBINHOOD CHAIN';
      network.dataset.connected = 'false';
      button.textContent = 'CONNECT WALLET';
    }
  };
  const onChainChanged = () => {
    void refreshNetwork().catch(() => setStatus('Unable to read wallet network.'));
  };
  button.addEventListener('click', async () => {
    if (busy) return;
    if (account) {
      const currentChain = await provider?.request({ method: 'eth_chainId' }).catch(() => null);
      if (String(currentChain).toLowerCase() !== CHAIN_ID) {
        setBusy(true);
        try {
          await switchToRobinhood();
          network.textContent = 'ROBINHOOD CHAIN';
          network.dataset.connected = 'true';
          setStatus(shortAddress(account), true);
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Unable to switch network.';
          setStatus(message.length > 90 ? message.slice(0, 87) + '…' : message);
        } finally {
          setBusy(false);
        }
        return;
      }
      provider?.removeListener?.('accountsChanged', onAccountsChanged);
      provider?.removeListener?.('chainChanged', onChainChanged);
      account = null;
      setBusy(false);
      setStatus('Address hidden. Revoke site access in your wallet to fully disconnect.');
      network.textContent = 'ROBINHOOD CHAIN';
      network.dataset.connected = 'false';
      return;
    }
    provider = getSelectedProvider();
    if (!provider) {
      setStatus(availableProviders.length > 1 ? 'Choose an injected wallet first.' : 'No browser wallet found. Open KICKERS in Robinhood Wallet or another EVM wallet browser.');
      return;
    }
    setBusy(true);
    try {
      const accounts = await provider.request({ method: 'eth_requestAccounts' }) as string[];
      if (!accounts?.length) throw new Error('No account was shared by the wallet.');
      account = accounts[0];
      const chain = await provider.request({ method: 'eth_chainId' }) as string;
      if (chain?.toLowerCase() !== CHAIN_ID) await switchToRobinhood();
      setStatus(shortAddress(account), true);
      network.textContent = 'ROBINHOOD CHAIN';
      network.dataset.connected = 'true';
      button.textContent = shortAddress(account);
      provider.on?.('accountsChanged', onAccountsChanged);
      provider.on?.('chainChanged', onChainChanged);
    } catch (error) {
      account = null;
      const message = error instanceof Error ? error.message : 'Wallet connection was cancelled or failed.';
      setStatus(message.length > 90 ? message.slice(0, 87) + '…' : message);
      button.textContent = 'CONNECT WALLET';
    } finally {
      setBusy(false);
    }
  });
  setStatus('Wallet not connected.');
  network.textContent = 'ROBINHOOD CHAIN';
  network.dataset.connected = 'false';
}
