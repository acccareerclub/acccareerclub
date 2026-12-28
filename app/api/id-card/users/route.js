// app/api/id-card/users/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/app/lib/mongodb";
import User from "@/app/models/User";

export const dynamic = "force-dynamic";

export async function GET(req) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim() || "";
    const id = searchParams.get("id")?.trim() || "";

    if (!search && !id) {
      return NextResponse.json({
        success: true,
        count: 0,
        users: [],
        message: "Provide a search term or user id",
      });
    }

    const query = {};

    if (id) {
      query._id = id;
    } else {
      query.$or = [
        { fullName: { $regex: search, $options: "i" } },
        { studentId: { $regex: search, $options: "i" } },
        { membershipId: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
        { department: { $regex: search, $options: "i" } },
        { "academicInfo.university.collegeName": { $regex: search, $options: "i" } },
        { "academicInfo.university.registrationNumber": { $regex: search, $options: "i" } },
      ];
    }

    const users = await User.find(query)
      .select(
        "fullName email phone studentId department role executiveBranch membershipId isActive isVerified personalInfo.profilePicture personalInfo.classOrYear personalInfo.bloodGroup academicInfo.university.collegeName academicInfo.university.session academicInfo.university.registrationNumber alumniInfo.batch"
      )
      .limit(id ? 1 : 8)
      .sort({ fullName: 1 })
      .lean();

    const normalized = users.map((u) => ({
      _id: u._id,
      fullName: u.fullName || "",
      email: u.email || "",
      phone: u.phone || "",
      studentId: u.studentId || "",
      membershipId: u.membershipId || "",
      department: u.department || "",
      role: u.role || "member",
      executiveBranch: u.executiveBranch || "",
      isActive: u.isActive !== false,
      isVerified: !!u.isVerified,
      profilePicture: u.personalInfo?.profilePicture || "",
      classOrYear: u.personalInfo?.classOrYear || "",
      bloodGroup: u.personalInfo?.bloodGroup || "",
      collegeName: u.academicInfo?.university?.collegeName || "",
      session: u.academicInfo?.university?.session || "",
      registrationNumber: u.academicInfo?.university?.registrationNumber || "",
      batch: u.alumniInfo?.batch || "",
    }));

    return NextResponse.json({
      success: true,
      count: normalized.length,
      users: normalized,
    });
  } catch (err) {
    console.error("ID card users API error:", err);
    return NextResponse.json(
      { success: false, message: "Failed to load users", error: err.message },
      { status: 500 }
    );
  }
}