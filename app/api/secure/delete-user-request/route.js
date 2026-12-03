// app/api/secure/delete-user-request/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/app/lib/mongodb";
import User from "@/app/models/User";
import { getCurrentUser } from "@/app/lib/authUtils";
import { sendEmail } from "@/app/lib/mailsystem";

const ALLOWED_ROLES = ["prefect", "itsecretary", "modarator", "assistant_prefect"];

// ============================================================
// DELETE — reject a pending user (deletes account + emails them)
// Body: { userId, reason? }
// ============================================================
export async function DELETE(request) {
  try {
    const token = request.cookies.get("auth_token")?.value;
    if (!token) {
      return NextResponse.json(
        { success: false, message: "Not authenticated" },
        { status: 401 },
      );
    }

    const decoded = getCurrentUser(token);
    if (!decoded || !ALLOWED_ROLES.includes(decoded.role)) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 403 },
      );
    }

    await connectToDatabase();

    const body = await request.json();
    const { userId, reason } = body;

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "User ID required" },
        { status: 400 },
      );
    }

    const targetUser = await User.findById(userId).select(
      "fullName email studentId isVerified",
    );

    if (!targetUser) {
      return NextResponse.json(
        { success: false, message: "User not found" },
        { status: 404 },
      );
    }

    // Safety: only allow rejecting UNVERIFIED users (pending requests)
    if (targetUser.isVerified) {
      return NextResponse.json(
        {
          success: false,
          message:
            "This user is already verified. Use deactivate/delete flow instead.",
        },
        { status: 400 },
      );
    }

    // Prevent self-reject (shouldn't happen, but guard anyway)
    if (String(decoded.userId) === String(targetUser._id)) {
      return NextResponse.json(
        { success: false, message: "You cannot reject your own account." },
        { status: 400 },
      );
    }

    // Send rejection email BEFORE deleting (we need the email address)
    try {
      await sendRejectionEmail({
        fullName: targetUser.fullName,
        email: targetUser.email,
        studentId: targetUser.studentId,
        reason: reason || "",
      });
    } catch (e) {
      console.error("Rejection email failed:", e);
      // Continue with deletion even if email fails
    }

    // Delete the user
    await User.findByIdAndDelete(userId);

    return NextResponse.json({
      success: true,
      message: `Request from "${targetUser.fullName}" rejected and account removed.`,
    });
  } catch (error) {
    console.error("Reject user error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to reject user" },
      { status: 500 },
    );
  }
}

// ============================================================
// Helper: rejection email
// ============================================================
async function sendRejectionEmail({ fullName, email, studentId, reason }) {
  const subject = `Registration Request Update - ACC Career Club`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #f9f9f9; border-radius: 10px;">
      <div style="background: linear-gradient(135deg, #3D444C, #994D35); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="color: #E7E3D8; margin: 0; font-size: 24px;">ACC Career Club</h1>
        <p style="color: #D3A16D; margin: 5px 0 0; font-size: 16px;">Adamjee Cantonment College</p>
      </div>

      <div style="background: white; padding: 30px; border-radius: 0 0 10px 10px;">
        <h2 style="color: #3D444C; margin-top: 0;">Registration Request Update</h2>

        <p style="color: #555;">Dear ${fullName},</p>

        <p style="color: #555;">
          Thank you for your interest in joining the ACC Career Club. After reviewing your
          registration request, we regret to inform you that your application could not be
          approved at this time.
        </p>

        ${
          reason
            ? `<div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; border-radius: 4px; margin: 20px 0;">
                 <p style="margin: 0; color: #856404;"><strong>Reason:</strong><br>${reason}</p>
               </div>`
            : ""
        }

        <div style="background: #f5f5f5; padding: 16px 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #994D35;">
          <p style="margin: 0; color: #3D444C;"><strong>${fullName}</strong></p>
          <p style="margin: 4px 0 0 0; color: #777; font-size: 13px;">
            ${email || ""}${studentId ? ` · ID: ${studentId}` : ""}
          </p>
        </div>

        <p style="color: #555;">
          As a result, your account registration has been removed from our system. If you believe
          this was a mistake or would like to reapply, please contact the club administration.
        </p>

        <div style="background: #f8d7da; border-left: 4px solid #dc3545; padding: 15px; border-radius: 4px; margin: 20px 0;">
          <p style="margin: 0; color: #721c24;">
            <strong>Your registration has been removed.</strong><br>
            You may reapply in the future if circumstances change.
          </p>
        </div>

        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">

        <p style="color: #777; font-size: 12px; text-align: center; margin: 0;">
          This is an automated message from ACC Career Club. Please do not reply to this email.
        </p>
      </div>
    </div>
  `;

  return await sendEmail({ to: email, subject, html });
}