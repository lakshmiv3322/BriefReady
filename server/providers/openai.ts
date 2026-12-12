export interface ModelInput {
  system: string;
  user: string;
  signal: AbortSignal;
}

export type callModel = (input: ModelInput) => Promise<string>;
