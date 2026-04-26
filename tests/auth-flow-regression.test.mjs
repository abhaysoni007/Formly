import assert from "node:assert/strict";
import fs from "node:fs";

const authSource = fs.readFileSync("src/routes/auth.tsx", "utf8");
const endpointsSource = fs.readFileSync("backend/endpoints.js", "utf8");

const cases = [
  {
    name: "signup has a confirm-password field with the requested placeholder",
    run() {
      assert.match(authSource, /id="confirmPassword"/);
      assert.match(authSource, /placeholder="confirm your password"/);
    },
  },
  {
    name: "auth mode switching goes through a single root handler",
    run() {
      assert.match(authSource, /function switchMode\(nextMode: "signup" \| "login"\)/);
      assert.match(authSource, /onClick=\{\(\) => switchMode\(m\)\}/);
    },
  },
  {
    name: "switching between signup and login clears password-only state",
    run() {
      const switchModeBlock = authSource.match(/function switchMode[\s\S]*?\n  \}/)?.[0] ?? "";
      assert.match(switchModeBlock, /setPassword\(""\)/);
      assert.match(switchModeBlock, /setConfirmPassword\(""\)/);
      assert.doesNotMatch(switchModeBlock, /setEmail\(""\)/);
    },
  },
  {
    name: "frontend signup requires strong password checks",
    run() {
      assert.match(authSource, /password\.length >= 8/);
      assert.match(authSource, /\/\[A-Z\]\//);
      assert.match(authSource, /\/\[a-z\]\//);
      assert.match(authSource, /\/\[0-9\]\//);
      assert.match(authSource, /\/\[\^A-Za-z0-9\]\//);
      assert.match(
        authSource,
        /Password must include uppercase, lowercase, number, special character/,
      );
    },
  },
  {
    name: "frontend signup blocks mismatched confirmation before API signup",
    run() {
      const signupBranch =
        authSource.match(/if \(mode === "signup"\) \{[\s\S]*?await signup/)?.[0] ?? "";
      assert.match(signupBranch, /if \(!passwordsMatch\)/);
      assert.match(signupBranch, /Passwords do not match/);
    },
  },
  {
    name: "backend signup enforces the same strong password policy",
    run() {
      assert.match(endpointsSource, /function validatePassword\(password\)/);
      assert.match(endpointsSource, /password\.length < 8/);
      assert.match(endpointsSource, /\/\[A-Z\]\//);
      assert.match(endpointsSource, /\/\[a-z\]\//);
      assert.match(endpointsSource, /\/\[0-9\]\//);
      assert.match(endpointsSource, /\/\[\^A-Za-z0-9\]\//);
      assert.match(endpointsSource, /Password must include/);
    },
  },
];

let passed = 0;

for (const testCase of cases) {
  process.stdout.write(`TEST: ${testCase.name}\n`);
  testCase.run();
  passed += 1;
  process.stdout.write(`PASS: ${testCase.name}\n`);
}

process.stdout.write(`\n${passed}/${cases.length} auth regression tests passed.\n`);
