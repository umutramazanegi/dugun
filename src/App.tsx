/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Layout } from "./components/layout/Layout";
import { Home } from "./pages/Home";
import { Templates } from "./pages/Templates";
import { Invitation } from "./pages/Invitation";
import { MemoryWall } from "./pages/MemoryWall";
import { Order } from "./pages/Order";
import { Admin } from "./pages/Admin";
import { Albums } from "./pages/Albums";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="sablonlar" element={<Templates />} />
          <Route path="siparis" element={<Order />} />
          <Route path="yonetim" element={<Admin />} />
          <Route path="album-giris" element={<Albums />} />
          <Route path="davetiye/:slug" element={<Invitation />} />
          <Route path="davet/:slug" element={<Invitation />} />
          <Route path="ani-duvari/:slug" element={<MemoryWall />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
