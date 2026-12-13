function useCounter(): number {
  return 1;
}

export function Counter({ enabled }: { enabled: boolean }) {
  if (enabled) {
    useCounter();
  }
  return <p>Compteur</p>;
}
