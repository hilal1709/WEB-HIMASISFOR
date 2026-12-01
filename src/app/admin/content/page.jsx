"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";


export default function ContentManagement() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("career");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [contents, setContents] = useState({});

  // Fetch all content sections
  useEffect(() => {
    async function fetchContents() {
      try {
        const response = await fetch("/api/content");
        if (response.ok) {
          const data = await response.json();
          const contentBySection = data.reduce((acc, item) => {
            acc[item.section] = item;
            return acc;
          }, {});
          setContents(contentBySection);
        } else {
          setMessage({ type: "error", text: "Gagal memuat konten" });
        }
      } catch (error) {
        console.error("Error fetching contents:", error);
        setMessage({ type: "error", text: "Error memuat konten" });
      } finally {
        setLoading(false);
      }
    }
    fetchContents();
  }, []);

  const handleSave = async (section, updatedData) => {
    setSaving(true);
    setMessage({ type: "", text: "" });

    try {
      const response = await fetch("/api/content", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          section,
          ...updatedData,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setContents((prev) => ({
          ...prev,
          [section]: data,
        }));
        setMessage({ type: "success", text: "Konten berhasil disimpan!" });
        
        // Refresh halaman setelah 1 detik
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      } else {
        setMessage({ type: "error", text: "Gagal menyimpan konten" });
      }
    } catch (error) {
      console.error("Error saving content:", error);
      setMessage({ type: "error", text: "Error menyimpan konten" });
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: "career", label: "Prospek Karir" },
    { id: "jumbotron-promo", label: "Jumbotron Promo" },
    { id: "magang", label: "Magang" },
    { id: "konversi-sks", label: "Konversi SKS" },
    { id: "bootcamp", label: "Bootcamp & Course" },
    { id: "layanan-akademik", label: "Layanan Akademik" },
    { id: "beasiswa", label: "Beasiswa" },
    { id: "kontak", label: "Kontak" },
    { id: "faq", label: "FAQ" },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6 lg:mb-8">
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">
            Content Management System
          </h1>
          <p className="mt-2 text-sm lg:text-base text-gray-600">
            Kelola konten halaman utama website
          </p>
        </div>

        {/* Alert Message */}
        {message.text && (
          <div
            className={`mb-4 lg:mb-6 p-3 lg:p-4 rounded-lg text-sm lg:text-base ${
              message.type === "success"
                ? "bg-green-100 text-green-800 border border-green-200"
                : "bg-red-100 text-red-800 border border-red-200"
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-2 lg:space-x-4 px-3 lg:px-6 overflow-x-auto scrollbar-hide">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-3 lg:py-4 px-3 lg:px-6 text-xs lg:text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? "border-red-600 text-red-600"
                      : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          <div className="p-4 lg:p-6">
            {activeTab === "career" && (
              <CareerEditor
                data={contents.career}
                onSave={(data) => handleSave("career", data)}
                saving={saving}
              />
            )}
            {activeTab === "jumbotron-promo" && (
              <JumbotronPromoEditor
                data={contents["jumbotron-promo"]}
                onSave={(data) => handleSave("jumbotron-promo", data)}
                saving={saving}
              />
            )}
            {activeTab === "beasiswa" && (
              <Link href="/admin/beasiswa" className="font-semibold text-maroon underline underline-offset-4">Buka CMS Beasiswa</Link>
            )}
            {activeTab === "magang" && (
              <Link href="/admin/magang" className="font-semibold text-maroon underline underline-offset-4">Buka CMS Magang</Link>
            )}
            {activeTab === "konversi-sks" && (
              <a href="/admin/konversi-sks" className="inline-flex rounded-md bg-maroon px-4 py-2 font-semibold text-white hover:bg-maroon-deep">
                Buka CMS Konversi SKS
              </a>
            )}

            {activeTab === "bootcamp" && (
              <a href="/admin/bootcamp" className="inline-flex min-h-10 items-center rounded-md bg-maroon px-4 text-sm font-semibold text-white hover:bg-maroon-deep">Buka CMS Bootcamp &amp; Course</a>
            )}
            {activeTab === "layanan-akademik" && (
              <Link href="/admin/layanan-akademik" className="inline-flex min-h-11 items-center rounded-md bg-maroon px-4 text-sm font-semibold text-white hover:bg-maroon-deep">
                Buka CMS Layanan Akademik
              </Link>
            )}
            {activeTab === "kontak" && (
              <Link href="/admin/kontak" className="inline-flex min-h-11 items-center rounded-md bg-maroon px-4 text-sm font-semibold text-white hover:bg-maroon-deep">
                Buka CMS Kontak
              </Link>
            )}
            {activeTab === "faq" && (
              <Link href="/admin/faq" className="font-semibold text-maroon underline underline-offset-4">Buka CMS FAQ</Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
// Career Section Editor
function CareerEditor({ data, onSave, saving }) {
  const [formData, setFormData] = useState({
    title: data?.title || "",
    data: data?.data?.careers ? { careers: data.data.careers } : { careers: [] },
  });

  useEffect(() => {
    if (data) {
      setFormData({
        title: data.title || "",
        data: data?.data?.careers ? { careers: data.data.careers } : { careers: [] },
      });
    }
  }, [data]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  const updateCareerItem = (index, field, value) => {
    const newCareers = [...formData.data.careers];
    newCareers[index] = { ...newCareers[index], [field]: value };
    setFormData({
      ...formData,
      data: { ...formData.data, careers: newCareers },
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Judul (gunakan HTML untuk styling)
        </label>
        <input
          type="text"
          value={formData.title}
          onChange={(e) =>
            setFormData({ ...formData, title: e.target.value })
          }
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
          placeholder="Prospek Karir Lulusan Sistem Informasi UISI"
        />
      </div>

      {/* Career Items */}
      <div className="border-t pt-6">
        <h3 className="text-lg font-semibold mb-4">Daftar Prospek Karir</h3>
        
        {formData.data.careers.map((career, index) => (
          <div key={index} className="mb-6 p-4 border border-gray-200 rounded-lg">
            <h4 className="font-medium mb-3">Karir {index + 1}</h4>
            
            <div className="space-y-3">
              <input
                type="text"
                value={career.id}
                onChange={(e) => updateCareerItem(index, "id", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                placeholder="ID (erp, auditor, consultant, analyst)"
                disabled
              />
              
              <input
                type="text"
                value={career.title}
                onChange={(e) => updateCareerItem(index, "title", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                placeholder="Nama karir"
              />
              
              <textarea
                value={career.description}
                onChange={(e) => updateCareerItem(index, "description", e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                placeholder="Deskripsi karir"
              />
              
              <input
                type="text"
                value={career.image}
                onChange={(e) => updateCareerItem(index, "image", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                placeholder="img/bidangerp.png"
              />
            </div>
          </div>
        ))}
      </div>

      <button
        type="submit"
        disabled={saving}
        className="w-full bg-red-600 text-white py-3 px-6 rounded-lg hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
      >
        {saving ? "Menyimpan..." : "Simpan Perubahan"}
      </button>
    </form>
  );
}

// Testimoni Editor
function JumbotronPromoEditor({ data, onSave, saving }) {
  const [formData, setFormData] = useState({
    title: data?.title || "",
    subtitle: data?.subtitle || "",
    content: data?.content || "",
    image: data?.image || "",
    data: data?.data && typeof data.data === 'object' ? data.data : { buttonText: "", buttonUrl: "" },
  });

  useEffect(() => {
    if (data) {
      setFormData({
        title: data.title || "",
        subtitle: data.subtitle || "",
        content: data.content || "",
        image: data.image || "",
        data: data.data && typeof data.data === 'object' ? data.data : { buttonText: "", buttonUrl: "" },
      });
    }
  }, [data]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Subtitle (Badge)
        </label>
        <input
          type="text"
          value={formData.subtitle}
          onChange={(e) =>
            setFormData({ ...formData, subtitle: e.target.value })
          }
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
          placeholder="sisfor uisi"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Judul
        </label>
        <input
          type="text"
          value={formData.title}
          onChange={(e) =>
            setFormData({ ...formData, title: e.target.value })
          }
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
          placeholder="Mari Bergabung Bersama Kami"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Deskripsi
        </label>
        <textarea
          value={formData.content}
          onChange={(e) =>
            setFormData({ ...formData, content: e.target.value })
          }
          rows={3}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
          placeholder="Bergabung bersama kami..."
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          URL Gambar Background
        </label>
        <input
          type="text"
          value={formData.image}
          onChange={(e) =>
            setFormData({ ...formData, image: e.target.value })
          }
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
          placeholder="img/gabung.png"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Teks Tombol
        </label>
        <input
          type="text"
          value={formData.data.buttonText}
          onChange={(e) =>
            setFormData({
              ...formData,
              data: { ...formData.data, buttonText: e.target.value },
            })
          }
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
          placeholder="Mari Bergabung"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          URL Tombol
        </label>
        <input
          type="text"
          value={formData.data.buttonUrl}
          onChange={(e) =>
            setFormData({
              ...formData,
              data: { ...formData.data, buttonUrl: e.target.value },
            })
          }
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
          placeholder="https://pmb.uisi.ac.id/prosedur"
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="w-full bg-red-600 text-white py-3 px-6 rounded-lg hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
      >
        {saving ? "Menyimpan..." : "Simpan Perubahan"}
      </button>
    </form>
  );
}
