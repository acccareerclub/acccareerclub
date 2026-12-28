// app/dashboard/settings/id-card/page.js

import React from "react";
import IdCardClient from "./IdCardClient";

export const metadata = {
  title: "Designation - ACC Career Club",
  description: "Manage settings for ACC Career Club members",
};

export const viewport = {
  themeColor: "#3D444C",
};

const IdCards = () => {
  return (
    <div>
      <IdCardClient />
    </div>
  );
};

export default IdCards;
