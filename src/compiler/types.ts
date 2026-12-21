// Kompilator-interface. All kodkörning går via ett CompilerBackend så att tjänsten
// kan bytas (t.ex. till en egen server eller en WebAssembly-kompilator) utan att
// resten av appen ändras.

export interface Diagnostic {
  line: number;
  column: number;
  severity: 'error' | 'warning' | 'note';
  message: string;
  /** Filnamn när felet finns i en annan fil än huvudfilen. */
  file?: string;
}

export interface RunResult {
  /** compile = kompileringsfel, run = programmet kördes, service = tjänsten svarade inte. */
  phase: 'compile' | 'run' | 'service';
  diagnostics: Diagnostic[];
  /** Kompilatorns råa text (utan färgkoder). */
  compilerOutput: string;
  stdout: string;
  stderr: string;
  exitCode: number | null;
  /** Programmet stoppades (tidsgräns eller för mycket output). */
  killed: boolean;
  truncated: boolean;
  backend: string;
  durationMs: number;
  /** Meddelande när tjänsten inte gick att nå. */
  serviceMessage?: string;
  /** Appens egen tidsgräns löpte ut innan tjänsten svarade. */
  timedOut?: boolean;
  /** Användaren tryckte på Stoppa. */
  stopped?: boolean;
}

export interface SourceFile {
  name: string;
  code: string;
}

export interface RunRequest {
  /** Huvudfilen (den med main). */
  code: string;
  stdin: string;
  /** Övriga filer. Alla .cpp-filer kompileras och länkas ihop på riktigt hos tjänsten. */
  files?: SourceFile[];
}

export interface CompilerBackend {
  id: 'ce' | 'wandbox';
  name: string;
  host: string;
  description: string;
  run(req: RunRequest, signal?: AbortSignal): Promise<RunResult>;
}

export const MAX_OUTPUT_CHARS = 20_000;
export const CLIENT_TIMEOUT_MS = 30_000;
