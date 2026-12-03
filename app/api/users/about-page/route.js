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
  
  // Normalize: lowercase and replace hyphens/underscores with spaces
  const r = roleKey.toLowerCase().replace(/[-_]+/g, " ").trim();

  if (r === "modarator" || r === "moderator") return 0; // Moderator (Top)
  if (r === "prefect") return 1;
  if (r === "assistant prefect") return 2;

  // General & Joint Secretaries come right after Assistant Prefect
  if (r === "general secretary") return 3;
  if (r === "joint secretary") return 4;

  if (r === "it secretary" || r === "itsecretary") return 5;
  
  // Any other secretary (e.g., "secretary of bcs", "secretary of english dept")
  // Note: This excludes the ones already caught above
  if (r.includes("secretary")) return 6;
  
  // Any representative
  if (r.includes("representative")) return 7;
  
  // Any student ambassador
  if (r.includes("ambassador")) return 8;
  
  // All other custom/dynamic roles (executives, etc.)
  return 9;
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
      if (r.roleKey) {
        // Normalize dynamic role keys just in case (e.g., "Joint-Secretary" -> "joint secretary")
        const normalizedKey = r.roleKey.toLowerCase().replace(/[-_]+/g, " ").trim();
        dynamicRoleMap[normalizedKey] = r.displayName;
      }
    });

    // ---------- Build the team array ----------
    const team = teamUsers.map((u) => {
      const rawRoleKey = (u.role || "").toLowerCase();
      const normalizedRoleKey = rawRoleKey.replace(/[-_]+/g, " ").trim();

      // Use the custom priority function (pass the normalized string)
      const priority = getRolePriority(normalizedRoleKey);
      const hideEmail = HIDE_EMAIL_ROLES.has(normalizedRoleKey);

      // Display name priority: DynamicRole > hardcoded label > title-cased role
      const roleDisplay =
        dynamicRoleMap[normalizedRoleKey] ||
        roleLabel(normalizedRoleKey) ||
        titleCase(normalizedRoleKey);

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
  // We normalize the lookup here too
  const r = String(role).toLowerCase().replace(/[-_]+/g, " ").trim();
  
  const map = {
    modarator: "Moderator",
    moderator: "Moderator",
    prefect: "Prefect",
    "assistant prefect": "Assistant Prefect",
    "general secretary": "General Secretary",
    "joint secretary": "Joint Secretary",
    "it secretary": "IT Secretary",
    itsecretary: "IT Secretary",
    admin: "Administrator",
    treasurer: "Treasurer",
    secretary: "Secretary",
    president: "President",
    "vice president": "Vice President",
  };
  return map[r] || null;
}

function titleCase(str = "") {
  return String(str)
    .replace(/[_-]+/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}