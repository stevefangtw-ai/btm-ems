import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import Shell from "./Shell";
import { A } from "../lib/data";

describe("Shell header", () => {
  it("shows the last-updated time derived from the data's actual range, not a hardcoded date", () => {
    render(
      <MemoryRouter>
        <Routes>
          <Route element={<Shell />}>
            <Route index element={<div />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    // The dataset's actual coverage ends at A.meta.to (2026-08-27 23:45:00),
    // not the hardcoded 2025-12-31 the header used to show regardless of data.
    const expected = A.meta.to.slice(0, 16).replace(" ", " ");
    expect(screen.getByText(new RegExp(expected))).toBeInTheDocument();
  });
});
