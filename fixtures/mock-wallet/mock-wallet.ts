export type MockScenario =
    | "happy_path"
    | "wallet_absent"
    | "wallet_denied"
    | "provider_stream_interrupted";

export function installMockWallet(scenario: MockScenario) {
    if (scenario === "wallet_absent") {
        return; // do nothing; window.aiwallet is not injected
    }

    let connected = scenario === "happy_path";
    let approved = connected;

    const wallet = {
        isAIWallet: true as const,
        host: "extension" as const,

        async request(
            method: string,
            params?: any,
            onEvent?: (event: any) => void,
        ): Promise<any> {
            if (method === "status") {
                return connected
                    ? { status: "connected", account: { name: "Mock ChatGPT" } }
                    : { status: "disconnected" };
            }

            if (method === "connect") {
                if (scenario === "wallet_denied") {
                    throw Object.assign(new Error("Visitor declined"), {
                        reason: "declined",
                        status: 403,
                    });
                }
                connected = true;
                approved = true;
                return { status: "connected", account: { name: "Mock ChatGPT" } };
            }

            if (method === "disconnect") {
                connected = false;
                return { status: "disconnected" };
            }

            if (method === "chat") {
                if (!approved) {
                    throw Object.assign(new Error("Site not connected"), {
                        status: 401,
                    });
                }

                // Emit a tool call first
                onEvent?.({
                    kind: "start",
                    account: { name: "Mock ChatGPT" },
                });
                onEvent?.({ kind: "text", delta: "Searching… " });

                const toolCall = {
                    id: "call_1",
                    name: "search_catalog",
                    arguments: { query: "AI" },
                };

                if (scenario === "provider_stream_interrupted") {
                    // End without a final result
                    return { interrupted: true };
                }

                // Return a result containing the tool call
                return {
                    text: "Searching… ",
                    toolCalls: [toolCall],
                };
            }

            if (method === "chat") {
                // Second chat call: return final text after tool result
                onEvent?.({ kind: "text", delta: "Here are the results." });
                return { text: "Here are the results." };
            }

            throw new Error(`Unknown wallet method: ${method}`);
        },

        onLink() {
            return () => {};
        },
    };

    (window as any).aiwallet = wallet;
}