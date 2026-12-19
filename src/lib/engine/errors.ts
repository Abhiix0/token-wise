export type Failure = {
  status: "insufficient-information" | "unsupported-pricing" | "invalid-input";
  code: string;
  message: string;
};

export function failure(code: string, message: string, status: Failure["status"] = "insufficient-information"): Failure {
  return { status, code, message };
}

export function isFailure<T extends object>(value: T | Failure): value is Failure {
  return "status" in value;
}
