import { Component, type ReactNode } from 'react';

interface State {
  error: Error | null;
}

/** Ett fel på en sida ska inte ge en helt vit skärm. Framstegen ligger i lagringen och påverkas inte. */
export class ErrorBoundary extends Component<{ children: ReactNode; resetKey: string }, State> {
  state: State = { error: null };
  static getDerivedStateFromError(error: Error): State {
    return { error };
  }
  componentDidUpdate(prev: { resetKey: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }
  render() {
    const e = this.state.error;
    if (!e) return this.props.children;
    // En sida som inte går att hämta: antingen finns en ny version, eller så saknas nätet.
    const load = /import|fetch|load|module/i.test(e.message);
    return (
      <div className="card" role="alert">
        <h2>{load ? 'Sidan gick inte att hämta' : 'Något gick fel på sidan'}</h2>
        <p>{load ? (navigator.onLine ? 'Appen har troligen uppdaterats. Ladda om för att få den nya versionen.' : 'Du är offline och har inte öppnat den här sidan förut.') : 'Dina framsteg är kvar. Ladda om, eller gå till en annan sida.'}</p>
        <button className="btn primary" onClick={() => location.reload()}>
          Ladda om
        </button>
        {!load && <p className="fine">{e.message}</p>}
      </div>
    );
  }
}
