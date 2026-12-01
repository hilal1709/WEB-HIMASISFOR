import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { JALUR_SECTIONS } from "@/lib/jalur-cms/schema";
import { REGULASI_SECTIONS } from "@/lib/regulasi-cms/schema";
import { MAGANG_SECTIONS } from "@/lib/magang-cms/schema";
import { KONVERSI_SECTIONS } from "@/lib/konversi-cms/schema";
import { SECTIONS as BOOTCAMP_SECTIONS } from "@/lib/bootcamp-cms/schema";

import { WARTA_SECTIONS } from "@/lib/warta-config";
import { LAYANAN_SECTIONS } from "@/lib/layanan-cms/schema";
import { BEASISWA_SECTIONS } from "@/lib/beasiswa-cms/schema";
import { FAQ_SECTIONS } from "@/lib/faq-cms/schema";
import { KONTAK_SECTIONS } from "@/lib/kontak-cms/schema";

const STUDIO_SECTIONS = [...JALUR_SECTIONS, ...REGULASI_SECTIONS, ...MAGANG_SECTIONS, ...KONVERSI_SECTIONS, ...BOOTCAMP_SECTIONS, ...WARTA_SECTIONS, ...LAYANAN_SECTIONS, ...BEASISWA_SECTIONS, ...FAQ_SECTIONS, ...KONTAK_SECTIONS];

// GET /api/content - Fetch all page content or specific section
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const section = searchParams.get("section");
    if (STUDIO_SECTIONS.includes(section)) return NextResponse.json({ error: "Section not found" }, { status: 404 });

    if (section) {
      // Fetch specific section
      const content = await prisma.pageContent.findUnique({
        where: {
          section: section,
          isActive: true,
        },
      });

      if (!content) {
        return NextResponse.json(
          { error: `Section '${section}' not found` },
          { status: 404 }
        );
      }

      // Parse JSON data if exists
      if (content.data) {
        try {
          content.data = JSON.parse(content.data);
        } catch (e) {
          console.error("Error parsing JSON data:", e);
        }
      }

      return NextResponse.json(content);
    }

    // Fetch all active content ordered
    const contents = await prisma.pageContent.findMany({
      where: {
        isActive: true,
        section: { notIn: STUDIO_SECTIONS },
      },
      orderBy: {
        order: "asc",
      },
    });

    // Parse JSON data for all contents
    const parsedContents = contents.map((content) => {
      if (content.data) {
        try {
          content.data = JSON.parse(content.data);
        } catch (e) {
          console.error("Error parsing JSON data:", e);
        }
      }
      return content;
    });

    return NextResponse.json(parsedContents);
  } catch (error) {
    console.error("Error fetching page content:", error);
    return NextResponse.json(
      { error: "Failed to fetch page content" },
      { status: 500 }
    );
  }
}

// PUT /api/content - Update page content (for CMS)
export async function PUT(request) {
  try {
    const body = await request.json();
    const { section, title, subtitle, content, image, data, isActive, order } = body;

    if (REGULASI_SECTIONS.includes(section)) return NextResponse.json({ error: "Gunakan CMS Regulasi Akademik" }, { status: 403 });
    if (JALUR_SECTIONS.includes(section)) return NextResponse.json({ error: "Gunakan CMS Jalur Kelulusan" }, { status: 403 });
    if (MAGANG_SECTIONS.includes(section)) return NextResponse.json({ error: "Gunakan CMS Magang" }, { status: 403 });
    if (KONVERSI_SECTIONS.includes(section)) return NextResponse.json({ error: "Gunakan CMS Konversi SKS" }, { status: 403 });
    if (WARTA_SECTIONS.includes(section)) return NextResponse.json({ error: "Gunakan CMS Warta" }, { status: 403 });
    if (LAYANAN_SECTIONS.includes(section)) return NextResponse.json({ error: "Gunakan CMS Layanan Akademik" }, { status: 403 });
    if (BOOTCAMP_SECTIONS.includes(section)) return NextResponse.json({ error: "Gunakan CMS Bootcamp & Course" }, { status: 403 });
    if (BEASISWA_SECTIONS.includes(section)) return NextResponse.json({ error: "Gunakan CMS Beasiswa" }, { status: 403 });
    if (FAQ_SECTIONS.includes(section)) return NextResponse.json({ error: "Gunakan CMS FAQ" }, { status: 403 });
    if (KONTAK_SECTIONS.includes(section)) return NextResponse.json({ error: "Gunakan CMS Kontak" }, { status: 403 });

    if (!section) {
      return NextResponse.json(
        { error: "Section is required" },
        { status: 400 }
      );
    }

    // Convert data object to JSON string if it's an object
    const dataString = typeof data === "object" ? JSON.stringify(data) : data;

    const updatedContent = await prisma.pageContent.upsert({
      where: { section },
      update: {
        title,
        subtitle,
        content,
        image,
        data: dataString,
        isActive,
        order,
      },
      create: {
        section,
        title,
        subtitle,
        content,
        image,
        data: dataString,
        isActive: isActive ?? true,
        order: order ?? 0,
      },
    });

    return NextResponse.json(updatedContent);
  } catch (error) {
    console.error("Error updating page content:", error);
    return NextResponse.json(
      { error: "Failed to update page content" },
      { status: 500 }
    );
  }
}

// DELETE /api/content - Delete page content (soft delete by setting isActive to false)
export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const section = searchParams.get("section");

    if (REGULASI_SECTIONS.includes(section)) return NextResponse.json({ error: "Gunakan CMS Regulasi Akademik" }, { status: 403 });
    if (JALUR_SECTIONS.includes(section)) return NextResponse.json({ error: "Gunakan CMS Jalur Kelulusan" }, { status: 403 });
    if (MAGANG_SECTIONS.includes(section)) return NextResponse.json({ error: "Gunakan CMS Magang" }, { status: 403 });
    if (KONVERSI_SECTIONS.includes(section)) return NextResponse.json({ error: "Gunakan CMS Konversi SKS" }, { status: 403 });
    if (WARTA_SECTIONS.includes(section)) return NextResponse.json({ error: "Gunakan CMS Warta" }, { status: 403 });
    if (LAYANAN_SECTIONS.includes(section)) return NextResponse.json({ error: "Gunakan CMS Layanan Akademik" }, { status: 403 });
    if (BOOTCAMP_SECTIONS.includes(section)) return NextResponse.json({ error: "Gunakan CMS Bootcamp & Course" }, { status: 403 });
    if (BEASISWA_SECTIONS.includes(section)) return NextResponse.json({ error: "Gunakan CMS Beasiswa" }, { status: 403 });
    if (FAQ_SECTIONS.includes(section)) return NextResponse.json({ error: "Gunakan CMS FAQ" }, { status: 403 });
    if (KONTAK_SECTIONS.includes(section)) return NextResponse.json({ error: "Gunakan CMS Kontak" }, { status: 403 });

    if (!section) {
      return NextResponse.json(
        { error: "Section is required" },
        { status: 400 }
      );
    }

    const deletedContent = await prisma.pageContent.update({
      where: { section },
      data: { isActive: false },
    });

    return NextResponse.json(deletedContent);
  } catch (error) {
    console.error("Error deleting page content:", error);
    return NextResponse.json(
      { error: "Failed to delete page content" },
      { status: 500 }
    );
  }
}
