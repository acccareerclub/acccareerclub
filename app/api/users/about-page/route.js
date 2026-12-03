// app/api/users/about-page/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/app/lib/mongodb";
import User from "@/app/models/User";
import Job from "@/app/models/Job";
import Company from "@/app/models/Company";
import Event from "@/app/models/Event";
import Session from "@/app/models/Session";
import DynamicRole from "@/app/models/DynamicRole";

export const revalidate = 300;

// ─────────────────────────────────────────────────────────────
// Roles that should NOT appear in the team grid
// ─────────────────────────────────────────────────────────────
const NON_STAFF_ROLES = new Set(["member", "alumni", ""]);

// Roles that should NOT have their email shown
const HIDE_EMAIL_ROLES = new Set(["modarator", "moderator"]);

// ─────────────────────────────────────────────────────────────
// Display priority — leaders first based on your custom order
// ─────────────────────────────────────────────────────────────
function getRolePriority(roleKey) {
  if (!roleKey) return 99;
  const r = roleKey.toLowerCase();

  if (r === "modarator" || r === "moderator") return 0; // Moderator (Top)
  if (r === "prefect") return 1;
  if (r === "assistant_prefect") return 2;
  if (r === "itsecretary") return 3;
  
  // Any other secretary (e.g., "secretary_of_bcs", "general_secretary")
  if (r.includes("secretary") && r !== "itsecretary") return 4;
  
  // Any representative
  if (r.includes("representative")) return 5;
  
  // Any student ambassador
  if (r.includes("ambassador")) return 6;
  
  // All other custom/dynamic roles (executives, etc.)
  return 7;
}

// ============= GET: public stats + team =============
export async function GET() {
  try {
    await connectToDatabase();

    // ---------- Stats ----------
    const [
      activeMembers,
      postedJobs,
      companies,
      eventsHosted,
      sessionsConducted,
    ] = await Promise.all([
      User.countDocuments({
        isActive: true,
        role: { $nin: [...NON_STAFF_ROLES] },
      }),
      Job.countDocuments({ isActive: true }),
      Company.countDocuments({ status: "published" }),
      Event.countDocuments({ isActive: true }),
      Session.countDocuments({ isActive: true }),
    ]);

    // ---------- Team Users ----------
    const teamUsers = await User.find({
      isActive: true,
      role: { $nin: [...NON_STAFF_ROLES] },
    })
      .select(
        "fullName email role executiveBranch personalInfo.profilePicture department membershipId",
      )
      .lean();

    // ---------- Build role display name lookup ----------
    const dynamicRoles = await DynamicRole.find({}).lean();
    const dynamicRoleMap = {};
    dynamicRoles.forEach((r) => {
      if (r.roleKey) dynamicRoleMap[r.roleKey.toLowerCase()] = r.displayName;
    });

    // ---------- Build the team array ----------
    const team = teamUsers.map((u) => {
      const roleKey = (u.role || "").toLowerCase();

      // Use the custom priority function
      const priority = getRolePriority(roleKey);
      const hideEmail = HIDE_EMAIL_ROLES.has(roleKey);

      // Display name priority: DynamicRole > hardcoded label > title-cased role
      const roleDisplay =
        dynamicRoleMap[roleKey] ||
        roleLabel(roleKey) ||
        titleCase(roleKey);

      return {
        _id: u._id,
        fullName: u.fullName || "",
        email: hideEmail ? null : u.email || "",
        role: u.role || "",
        roleDisplay,
        executiveBranch: u.executiveBranch || "",
        department: u.department || "",
        membershipId: u.membershipId || "",
        profilePicture: u.personalInfo?.profilePicture || "",
        priority,
      };
    });

    // Sort: priority first, then alphabetically by name for ties
    team.sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      return (a.fullName || "").localeCompare(b.fullName || "");
    });

    return NextResponse.json(
      {
        success: true,
        stats: {
          activeMembers,
          postedJobs,
          companies,
          eventsHosted,
          sessionsConducted,
        },
        team,
      },
      {
        headers: {
          "Cache-Control":
            "public, s-maxage=300, stale-while-revalidate=600",
        },
      },
    );
  } catch (error) {
    console.error("❌ About page API error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to load about page data" },
      { status: 500 },
    );
  }
}

// ---------- Helpers ----------
function roleLabel(role) {
  const map = {
    modarator: "Moderator",
    moderator: "Moderator",
    prefect: "Prefect",
    assistant_prefect: "Assistant Prefect",
    itsecretary: "IT Secretary",
    admin: "Administrator",
    treasurer: "Treasurer",
    secretary: "Secretary",
    president: "President",
    vice_president: "Vice President",
    "vice-president": "Vice President",
  };
  return map[role] || null;
}

function titleCase(str = "") {
  return String(str)
    .replace(/[_-]+/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}