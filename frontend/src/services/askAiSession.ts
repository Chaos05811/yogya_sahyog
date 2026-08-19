let resumedThisProcess = false;

export function shouldResumeLastConvo(): boolean {
  if (resumedThisProcess) {
    return false;
  }
  resumedThisProcess = true;
  return true;
}

export function resetAskAiSession(): void {
  resumedThisProcess = false;
}
