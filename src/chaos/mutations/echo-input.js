export const echoInput = {
  id: 'echo-input',
  name: 'ECHO INPUT',
  description: 'Your old movement echoes back into your current direction.',
  category: 'control',
  difficulty: 3,
  weight: 1,
  durationMs: 10000,
  maxDifficulty: 10,

  activate(context, state) {
    state.previousEchoInput = context.inputManager.echoInput;
    state.previousEchoDelayMs = context.inputManager.echoDelayMs;

    context.inputManager.echoInput = true;
    context.inputManager.echoDelayMs = 260;
  },

  deactivate(context, state) {
    context.inputManager.echoInput = state.previousEchoInput ?? false;
    context.inputManager.echoDelayMs = state.previousEchoDelayMs ?? 220;
  }
};