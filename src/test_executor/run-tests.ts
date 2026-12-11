import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { installMockWallet, MockScenario } from "../../fixtures/mock-wallet/mock-wallet";

interface TestCase {
    test_case_key: string;
    boundary: string;
    mock_scenario: MockScenario;
    test_steps: string[];
    expected_result: string;
}

const testCases: TestCase[] = JSON.parse(
    fs.readFileSync("generated/test_cases/test_cases.json", "utf8"),
).test_cases;

const results: any[] = [];

for (const tc of testCases) {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();

    const logs: string[] = [];
    page.on("console", (msg) => logs.push(msg.text()));

    await page.addInitScript(installMockWallet, tc.mock_scenario);

    try {
        await page.goto("http://localhost:8080/fixtures/test-harness.html");

        let passed = false;

        if (tc.test_case_key === "TC-CONNECT-001") {
            await page.click("#connect");
            await page.waitForFunction(() => {
                const el = document.getElementById("status");
                return el && el.textContent?.includes("connected");
            });
            passed = true;
        }

        if (tc.test_case_key === "TC-CONNECT-002") {
            await page.click("#connect");
            await page.waitForTimeout(500);
            const status = await page.textContent("#status");
            passed = status?.includes("error") || status?.includes("disconnected");
        }

        if (tc.test_case_key === "TC-CONNECT-003") {
            const status = await page.textContent("#status");
            passed = status?.includes("noWallet");
        }

        if (tc.test_case_key === "TC-TOOL-001") {
            await page.click("#send");
            await page.waitForFunction(() => {
                const el = document.getElementById("answer");
                return el && el.textContent?.includes("Here are the results");
            });
            passed = true;
        }

        if (tc.test_case_key === "TC-TOOL-002" || tc.test_case_key === "TC-TOOL-003") {
            await page.click("#send");
            await page.waitForTimeout(1000);
            const status = await page.textContent("#status");
            passed = !logs.some((l) => l.includes("Unhandled"));
        }

        if (tc.test_case_key === "TC-PROVIDER-001") {
            await page.click("#send");
            await page.waitForTimeout(1000);
            const answer = await page.textContent("#answer");
            passed = answer?.includes("Searching");
        }

        results.push({
            test_case_key: tc.test_case_key,
            status: passed ? "pass" : "fail",
            boundary: tc.boundary,
            logs,
            screenshot: passed ? null : `generated/execution_results/${tc.test_case_key}.png`,
        });

        if (!passed) {
            await page.screenshot({
                path: `generated/execution_results/${tc.test_case_key}.png`,
            });
        }
    } catch (error) {
        results.push({
            test_case_key: tc.test_case_key,
            status: "error",
            boundary: tc.boundary,
            error: String(error),
            logs,
        });
    } finally {
        await browser.close();
    }
}

fs.writeFileSync(
    "generated/execution_results/execution_results.json",
    JSON.stringify({ results }, null, 2),
);