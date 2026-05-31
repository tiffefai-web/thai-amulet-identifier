"use client";

import React, { useState, useEffect, useRef } from "react";
import { 
  UploadCloud, 
  History, 
  Sparkles, 
  AlertTriangle, 
  Coins, 
  Calendar, 
  BookOpen, 
  Trash2, 
  Info,
  RefreshCw,
  Compass,
  Layers,
  Heart
} from "lucide-react";
import { AmuletAnalysisResult, AmuletHistoryItem } from "@/types";

export default function Home() {
  // สถานะหลักของแอป
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragActive, setIsDragActive] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AmuletAnalysisResult | null>(null);
  const [history, setHistory] = useState<AmuletHistoryItem[]>([]);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // โหลดประวัติการส่องพระเครื่องจาก LocalStorage ตอนเข้าเว็บครั้งแรก
  useEffect(() => {
    const savedHistory = localStorage.getItem("amulet_search_history");
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (err) {
        console.error("Failed to parse search history:", err);
      }
    }
  }, []);

  // บันทึกประวัติการส่องลง LocalStorage เมื่อมีการอัปเดตประวัติ
  const saveHistory = (newHistory: AmuletHistoryItem[]) => {
    setHistory(newHistory);
    localStorage.setItem("amulet_search_history", JSON.stringify(newHistory));
  };

  // จัดการเมื่อลากรูปภาพมาเหนือพื้นที่อัปโหลด
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  // จัดการเมื่อวางไฟล์รูปภาพ
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  // จัดการเมื่อกดปุ่มอัปโหลดรูปภาพ
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  // ตรวจสอบความถูกต้องของขนาดและประเภทไฟล์
  const validateAndSetFile = (file: File) => {
    setErrorMsg(null);
    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    const maxSize = 5 * 1024 * 1024; // 5MB

    if (!validTypes.includes(file.type)) {
      setErrorMsg("ขออภัย ระบบรองรับเฉพาะไฟล์รูปภาพสกุล JPEG, PNG หรือ WebP เท่านั้น");
      return;
    }

    if (file.size > maxSize) {
      setErrorMsg("ขออภัย ขนาดรูปภาพใหญ่เกิน 5MB กรุณาอัปโหลดรูปภาพขนาดเล็กกว่า 5MB");
      return;
    }

    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    setAnalysisResult(null); // เคลียร์ผลลัพธ์เก่าเมื่อเลือกรูปใหม่
  };

  // รีเซ็ตการเลือกรูปภาพ
  const handleReset = () => {
    setSelectedFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setAnalysisResult(null);
    setErrorMsg(null);
    setIsDemoMode(false);
  };

  // ฟังก์ชันวิเคราะห์พระเครื่อง
  const handleAnalyze = async () => {
    if (!selectedFile) return;

    setIsLoading(true);
    setErrorMsg(null);
    setIsDemoMode(false);

    try {
      // แปลงไฟล์ภาพเป็น Base64
      const reader = new FileReader();
      reader.readAsDataURL(selectedFile);
      
      reader.onloadend = async () => {
        const base64Image = reader.result as string;

        // เรียก API ไปยังฝั่ง Backend
        const response = await fetch("/api/analyze", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            image: base64Image,
            fileName: selectedFile.name,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "เกิดข้อผิดพลาดในการตรวจสอบภาพ");
        }

        const result: AmuletAnalysisResult = data;
        setAnalysisResult(result);
        setIsDemoMode(!!data.is_demo);

        // หากผลลัพธ์ได้รับการยืนยันว่าเป็นพระเครื่อง ให้เก็บลงในประวัติ 10 รายการล่าสุด
        if (result.is_amulet) {
          const newHistoryItem: AmuletHistoryItem = {
            id: Date.now().toString(),
            timestamp: Date.now(),
            imageUrl: base64Image,
            result: result,
          };

          // ตัดให้เหลือไม่เกิน 9 รายการเดิม เพื่อรวมกับรายการใหม่เป็น 10
          const updatedHistory = [
            newHistoryItem,
            ...history.filter((h) => h.result.amulet_name !== result.amulet_name),
          ].slice(0, 10);

          saveHistory(updatedHistory);
        }
      };

      reader.onerror = () => {
        throw new Error("ไม่สามารถอ่านไฟล์รูปภาพได้");
      };

    } catch (err: unknown) {
      const error = err as Error;
      console.error(error);
      setErrorMsg(error.message || "เกิดข้อผิดพลาดในการเรียกใช้ระบบวิเคราะห์ AI");
    } finally {
      setIsLoading(false);
    }
  };

  // โหลดรายการประวัติเก่ากลับมาแสดงผล
  const handleLoadHistory = (item: AmuletHistoryItem) => {
    setErrorMsg(null);
    setSelectedFile(null);
    setPreviewUrl(item.imageUrl);
    setAnalysisResult(item.result);
    setIsDemoMode(false);
    
    // เลื่อนหน้าจอขึ้นไปดูผลลัพธ์
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ล้างประวัติทั้งหมด
  const handleClearHistory = () => {
    if (confirm("คุณต้องการล้างประวัติการค้นหาพระเครื่องทั้งหมดใช่หรือไม่?")) {
      saveHistory([]);
    }
  };

  return (
    <div className="min-h-screen bg-gold-pattern py-10 px-4 md:px-8 text-stone-900 dark:text-stone-100 selection:bg-amber-500 selection:text-white">
      <div className="max-w-4xl mx-auto space-y-10">
        
        {/* ================= HEADER AREA ================= */}
        <header className="text-center space-y-4 relative">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
          
          <div className="inline-flex items-center justify-center p-3 rounded-full bg-amber-950 text-amber-400 border border-amber-500/30 gold-glow mb-2 animate-gold-pulse">
            <Compass className="w-10 h-10 animate-gold-spin" />
          </div>
          
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-amber-800 via-amber-600 to-yellow-600 dark:from-amber-400 dark:via-yellow-400 dark:to-amber-500 bg-clip-text text-transparent">
            สุวรรณมงคล AI
          </h1>
          <p className="text-sm md:text-base text-stone-600 dark:text-stone-400 max-w-xl mx-auto font-light leading-relaxed">
            สัมผัสประสบการณ์วิเคราะห์พระเครื่องไทยอัจฉริยะด้วยระบบปัญญาประดิษฐ์ ค้นหาประวัติ พุทธคุณ และการประเมินราคาเช่าบูชาขั้นต้นอย่างง่ายดายในชั่วพริบตา
          </p>
        </header>

        {/* ================= MAIN INTERFACE ================= */}
        <main className="grid grid-cols-1 gap-8">
          
          {/* ส่วนการอัปโหลดไฟล์ */}
          <section className="bg-white/80 dark:bg-stone-900/80 backdrop-blur-md rounded-3xl p-6 md:p-8 border border-amber-500/20 shadow-xl space-y-6">
            
            <h2 className="text-xl font-bold flex items-center gap-2 border-b border-stone-200 dark:border-stone-800 pb-3 text-stone-800 dark:text-stone-200">
              <Sparkles className="w-5 h-5 text-amber-500" />
              อัปโหลดรูปภาพพระเครื่องเพื่อตรวจดู
            </h2>

            {/* พื้นที่ Drag & Drop */}
            {!previewUrl ? (
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`relative border-2 border-dashed rounded-2xl p-8 md:p-12 text-center cursor-pointer transition-all duration-300 flex flex-col items-center justify-center space-y-4 group ${
                  isDragActive 
                    ? "border-amber-500 bg-amber-50/50 dark:bg-amber-950/20 scale-[0.99]" 
                    : "border-stone-300 dark:border-stone-700 hover:border-amber-400 dark:hover:border-amber-600 hover:bg-stone-50/50 dark:hover:bg-stone-800/30"
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/jpeg, image/png, image/webp"
                  className="hidden"
                  id="amulet-file-input"
                />
                
                <div className="p-4 rounded-full bg-amber-50 dark:bg-stone-800 group-hover:bg-amber-100 dark:group-hover:bg-stone-700 transition-colors">
                  <UploadCloud className="w-12 h-12 text-amber-600 dark:text-amber-400 group-hover:scale-110 transition-transform duration-300" />
                </div>
                
                <div className="space-y-1">
                  <p className="font-semibold text-stone-800 dark:text-stone-200 text-base md:text-lg">
                    ลากรูปภาพมาวางที่นี่ หรือ <span className="text-amber-600 dark:text-amber-400 underline decoration-dotted underline-offset-4">คลิกเพื่อเลือกไฟล์</span>
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    รองรับไฟล์รูปภาพ JPEG, PNG, WebP ขนาดไม่เกิน 5MB
                  </p>
                </div>
              </div>
            ) : (
              /* ส่วนแสดงพรีวิวภาพ */
              <div className="space-y-6">
                <div className="relative rounded-2xl overflow-hidden border border-amber-500/20 bg-stone-100 dark:bg-stone-950 max-h-[350px] md:max-h-[450px] flex items-center justify-center group">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Amulet Preview"
                    className="max-h-[350px] md:max-h-[450px] object-contain w-full h-auto transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-stone-950/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-between p-4">
                    <p className="text-white text-xs font-light">
                      {selectedFile ? `ขนาดภาพ: ${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB` : "ดูภาพตัวอย่างประวัติการบันทึก"}
                    </p>
                  </div>
                </div>

                {/* ปุ่มควบคุม */}
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <button
                    onClick={handleReset}
                    disabled={isLoading}
                    className="px-6 py-3 rounded-xl border border-stone-300 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800 font-medium text-stone-700 dark:text-stone-300 transition-colors disabled:opacity-50"
                  >
                    ลบรูปและเลือกใหม่
                  </button>
                  
                  {selectedFile && !analysisResult && (
                    <button
                      onClick={handleAnalyze}
                      disabled={isLoading}
                      className="px-8 py-3 rounded-xl bg-gradient-to-r from-amber-600 to-yellow-600 hover:from-amber-700 hover:to-yellow-700 text-white font-bold transition-all transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 flex items-center justify-center gap-2 gold-glow"
                    >
                      {isLoading ? (
                        <>
                          <RefreshCw className="w-5 h-5 animate-spin" />
                          <span>กำลังตรวจสอบพระเครื่องด้วย AI...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-5 h-5" />
                          <span>วิเคราะห์พระเครื่อง</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* ข้อความแจ้งเตือนข้อผิดพลาด */}
            {errorMsg && (
              <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-500/20 text-red-700 dark:text-red-400 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="text-sm">
                  <span className="font-bold">เกิดข้อผิดพลาด: </span>
                  {errorMsg}
                </div>
              </div>
            )}

          </section>

          {/* ================= LOADING STIMULATION ================= */}
          {isLoading && (
            <section className="bg-white/40 dark:bg-stone-900/40 rounded-3xl p-12 border border-amber-500/10 shadow-inner flex flex-col items-center justify-center space-y-6 text-center">
              <div className="relative">
                <div className="w-20 h-20 border-4 border-amber-500/10 border-t-amber-500 rounded-full animate-spin"></div>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-amber-500">
                  <Sparkles className="w-6 h-6 animate-pulse" />
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-semibold text-amber-800 dark:text-amber-400 animate-pulse">
                  กำลังพิจารณาลักษณะพระเครื่อง
                </h3>
                <p className="text-sm text-stone-500 dark:text-stone-400 max-w-sm">
                  ระบบกำลังอ่านพิกเซล วิเคราะห์มวลสาร พิมพ์ทรง ค้นฐานข้อมูลพุทธคุณ และประเมินราคาจากความเก่าโบราณ โปรดรอสักครู่...
                </p>
              </div>
            </section>
          )}

          {/* ================= RESULTS STATE ================= */}
          {analysisResult && !isLoading && (
            <section className="space-y-6 animate-fade-in">
              
              {/* ตรวจพบว่าไม่ใช่พระเครื่อง */}
              {!analysisResult.is_amulet ? (
                <div className="bg-amber-50/50 dark:bg-amber-950/20 rounded-3xl p-6 md:p-8 border border-amber-500/30 shadow-lg text-center space-y-4">
                  <div className="inline-flex p-3 rounded-full bg-amber-100 dark:bg-stone-800 text-amber-600 dark:text-amber-400">
                    <Info className="w-10 h-10" />
                  </div>
                  <h3 className="text-2xl font-bold text-stone-800 dark:text-stone-200">
                    ไม่ใช่พระเครื่องไทย
                  </h3>
                  <p className="text-stone-600 dark:text-stone-400 max-w-lg mx-auto leading-relaxed text-sm md:text-base">
                    {analysisResult.explanation || "ภาพถ่ายที่อัปโหลดเข้ามาระบบไม่สามารถตรวจพบเค้าโครง ทรง หรือลักษณะเฉพาะที่เป็นพระเครื่องไทยได้ กรุณาอัปโหลดรูปภาพพระเครื่องแบบเดี่ยว ซูมสัดส่วน และไม่ย้อนแสงเพื่อความแม่นยำ"}
                  </p>
                </div>
              ) : (
                /* กรณีวิเคราะห์สำเร็จว่าเป็นพระเครื่อง */
                <div className="bg-white/95 dark:bg-stone-900/95 backdrop-blur-md rounded-3xl border border-amber-500/30 overflow-hidden shadow-2xl gold-glow relative">
                  
                  {/* แถบสีทองระบุประเภท/โหมดจำลอง */}
                  <div className="bg-gradient-to-r from-amber-800 via-amber-700 to-yellow-600 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-amber-300" />
                      <span className="font-semibold text-sm md:text-base tracking-wide">
                        ผลลัพธ์การส่องพระเครื่องอัจฉริยะ (AI Analysis)
                      </span>
                    </div>
                    {isDemoMode && (
                      <span className="text-xs bg-amber-400/20 text-yellow-300 border border-yellow-400/40 rounded-full px-3 py-1 font-bold">
                        🔮 โหมดสาธิต (Demo)
                      </span>
                    )}
                  </div>

                  <div className="p-6 md:p-8 space-y-8">
                    
                    {/* ส่วนหัวข้อมูลหลัก */}
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-stone-200 dark:border-stone-800 pb-6">
                      <div className="space-y-1">
                        <span className="text-xs font-bold text-amber-700 dark:text-amber-400 tracking-widest uppercase">
                          พบวัตถุมงคลยอดนิยม
                        </span>
                        <h3 className="text-2xl md:text-3xl font-extrabold text-stone-950 dark:text-white">
                          {analysisResult.amulet_name}
                        </h3>
                      </div>
                      
                      {/* ความมั่นใจของ AI */}
                      <div className="bg-amber-500/10 dark:bg-amber-400/5 border border-amber-500/30 rounded-2xl p-3 flex items-center gap-3 shrink-0">
                        <div className="w-12 h-12 rounded-full border-4 border-amber-500/20 border-t-amber-500 flex items-center justify-center font-extrabold text-amber-600 dark:text-amber-400 text-sm">
                          {analysisResult.confidence}%
                        </div>
                        <div className="text-left">
                          <p className="text-[10px] text-stone-500 dark:text-stone-400 uppercase font-bold tracking-wider">
                            ระดับความมั่นใจ
                          </p>
                          <p className="text-xs font-bold text-stone-800 dark:text-stone-200">
                            {analysisResult.confidence >= 90 ? "แม่นยำสูงมาก" : analysisResult.confidence >= 70 ? "ความแม่นยำปานกลาง" : "วิเคราะห์เบื้องต้น (ต่ำ)"}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* การจัดหมวดหมู่ข้อมูลพระแบบกริต */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      
                      {/* ข้อมูลพื้นฐาน */}
                      <div className="space-y-4">
                        
                        {/* วัดหรือสำนัก */}
                        <div className="flex items-start gap-3 bg-stone-50 dark:bg-stone-950/40 p-3 rounded-xl border border-stone-200/50 dark:border-stone-800/50">
                          <BookOpen className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                          <div>
                            <h4 className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase">วัดหรือสถานที่จัดสร้าง</h4>
                            <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">{analysisResult.temple || "ไม่ระบุข้อมูลแน่ชัด"}</p>
                          </div>
                        </div>

                        {/* ปีจัดสร้าง */}
                        <div className="flex items-start gap-3 bg-stone-50 dark:bg-stone-950/40 p-3 rounded-xl border border-stone-200/50 dark:border-stone-800/50">
                          <Calendar className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                          <div>
                            <h4 className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase">ปีที่จัดสร้าง</h4>
                            <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">{analysisResult.creation_year || "ไม่ระบุข้อมูลแน่ชัด"}</p>
                          </div>
                        </div>

                        {/* เนื้อพระ */}
                        <div className="flex items-start gap-3 bg-stone-50 dark:bg-stone-950/40 p-3 rounded-xl border border-stone-200/50 dark:border-stone-800/50">
                          <Layers className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                          <div>
                            <h4 className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase">เนื้อพระ / มวลสาร</h4>
                            <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">{analysisResult.material || "ไม่ระบุข้อมูลแน่ชัด"}</p>
                          </div>
                        </div>

                      </div>

                      {/* พุทธคุณและราคา */}
                      <div className="space-y-4">
                        
                        {/* พุทธคุณ */}
                        <div className="flex items-start gap-3 bg-stone-50 dark:bg-stone-950/40 p-3 rounded-xl border border-stone-200/50 dark:border-stone-800/50">
                          <Heart className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                          <div>
                            <h4 className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase">พุทธคุณมงคลเลื่องลือ</h4>
                            <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">{analysisResult.virtues || "ไม่ระบุข้อมูลแน่ชัด"}</p>
                          </div>
                        </div>

                        {/* ช่วงราคาเช่าบูชา */}
                        <div className="flex items-start gap-3 bg-amber-500/5 dark:bg-amber-400/5 p-3 rounded-xl border border-amber-500/20">
                          <Coins className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                          <div>
                            <h4 className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase">ราคาเช่าบูชาโดยประมาณในตลาด</h4>
                            <p className="text-base font-extrabold text-amber-800 dark:text-amber-300">{analysisResult.price_range || "หลักร้อยถึงหลักพันบาทโดยประมาณ"}</p>
                          </div>
                        </div>

                      </div>

                    </div>

                    {/* ประวัติโดยสังเขป */}
                    <div className="bg-stone-50 dark:bg-stone-950/30 p-5 rounded-2xl border border-stone-200/60 dark:border-stone-800/60 space-y-2">
                      <h4 className="text-sm font-bold text-stone-700 dark:text-stone-300 flex items-center gap-2 border-b border-stone-200/60 dark:border-stone-800/60 pb-2">
                        <BookOpen className="w-4 h-4 text-amber-600" />
                        ประวัติย่อของพระเครื่องและผู้สร้าง
                      </h4>
                      <p className="text-xs md:text-sm text-stone-600 dark:text-stone-400 leading-relaxed font-light">
                        {analysisResult.history || "ไม่มีข้อมูลประวัติผู้สร้างระบุแน่ชัดในแหล่งอ้างอิงหลัก"}
                      </p>
                    </div>

                    {/* ความคิดเห็นและลักษณะเฉพาะทางกายภาพของ AI */}
                    <div className="bg-stone-50 dark:bg-stone-950/30 p-5 rounded-2xl border border-stone-200/60 dark:border-stone-800/60 space-y-2">
                      <h4 className="text-sm font-bold text-stone-700 dark:text-stone-300 flex items-center gap-2 border-b border-stone-200/60 dark:border-stone-800/60 pb-2">
                        <Info className="w-4 h-4 text-amber-600" />
                        ข้อพิจารณาและลักษณะเด่นจากการสังเกต
                      </h4>
                      <p className="text-xs md:text-sm text-stone-600 dark:text-stone-400 leading-relaxed font-light">
                        {analysisResult.explanation}
                      </p>
                    </div>

                    {/* กรณีความมั่นใจต่ำ: เสนอตัวเลือกอื่นที่เป็นไปได้ */}
                    {analysisResult.alternative_amulets && analysisResult.alternative_amulets.length > 0 && (
                      <div className="space-y-3 p-4 bg-amber-500/5 dark:bg-stone-950/50 rounded-2xl border border-amber-500/10">
                        <h4 className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wide">
                          พระเครื่องทางเลือกที่อาจใกล้เคียง (เนื่องจากความเก่าหรือพิมพ์ทรง):
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {analysisResult.alternative_amulets.map((item, idx) => (
                            <span 
                              key={idx} 
                              className="text-xs bg-amber-500/10 dark:bg-amber-400/5 text-amber-800 dark:text-amber-300 px-3 py-1 rounded-full border border-amber-500/20 font-medium"
                            >
                              • {item}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                  </div>

                </div>
              )}

              {/* ================= WARNING STATEMENT ================= */}
              <div className="bg-amber-500/10 dark:bg-amber-500/5 border border-amber-500/30 rounded-2xl p-5 md:p-6 text-amber-900 dark:text-amber-400 flex items-start gap-4">
                <AlertTriangle className="w-6 h-6 md:w-8 md:h-8 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-2">
                  <h4 className="font-extrabold text-sm md:text-base text-amber-850 dark:text-amber-300">
                    ⚠️ คำเตือนการใช้งานและข้อพิจารณาสำคัญ
                  </h4>
                  <p className="text-xs md:text-sm leading-relaxed font-light">
                    ผลวิเคราะห์เป็นการประเมินเบื้องต้นจากข้อมูลรูปภาพที่ผู้ใช้อัปโหลดเข้ามาเท่านั้น 
                    <span className="font-bold"> ไม่ใช่การรับประกันความแท้ (Certified Authentic) หรือรับรองมูลค่าที่แท้จริงในวงการ </span> 
                    เนื่องจากภาพถ่ายอาจมีอุณหภูมิสี แสง และเงาที่คลาดเคลื่อนจากองค์จริง การพิจารณาความแท้-เก๊ของพระเครื่องไทยจำเป็นต้องสัมผัสองค์จริง วิเคราะห์คราบความชื้น ความแห้ง แยกลายกนก มวลสาร ตลอดจนรอยกลึงด้านข้างพระเครื่องโดยผู้เชี่ยวชาญก่อนทำการเช่าซื้อหรือแลกเปลี่ยนเพื่อความปลอดภัยสูงสุด
                  </p>
                </div>
              </div>

            </section>
          )}

          {/* ================= SEARCH HISTORY ================= */}
          {history.length > 0 && (
            <section className="bg-white/80 dark:bg-stone-900/80 backdrop-blur-md rounded-3xl p-6 border border-stone-200 dark:border-stone-800 shadow-lg space-y-4">
              
              <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-3">
                <h3 className="text-lg font-bold flex items-center gap-2 text-stone-800 dark:text-stone-200">
                  <History className="w-5 h-5 text-amber-600" />
                  ประวัติการส่องพระล่าสุด (บันทึกในเครื่อง)
                </h3>
                <button
                  onClick={handleClearHistory}
                  className="text-xs text-red-500 hover:text-red-600 transition-colors flex items-center gap-1 font-medium"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  ล้างประวัติ
                </button>
              </div>

              {/* รายการการ์ดประวัติย้อนหลัง */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {history.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => handleLoadHistory(item)}
                    className="flex gap-3 bg-stone-50 dark:bg-stone-950/40 p-3 rounded-2xl border border-stone-200/80 dark:border-stone-800/80 cursor-pointer hover:border-amber-400 dark:hover:border-amber-600 hover:bg-stone-100/50 dark:hover:bg-stone-850/40 transition-all duration-300 group shadow-sm hover:shadow"
                  >
                    <div className="w-14 h-14 rounded-xl overflow-hidden bg-stone-200 dark:bg-stone-900 shrink-0 border border-stone-200 dark:border-stone-800 flex items-center justify-center relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.imageUrl}
                        alt={item.result.amulet_name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      />
                    </div>
                    
                    <div className="flex flex-col justify-between overflow-hidden text-left min-w-0 flex-1">
                      <div className="space-y-0.5">
                        <h4 className="text-xs font-bold text-stone-800 dark:text-stone-200 truncate group-hover:text-amber-700 dark:group-hover:text-amber-400 transition-colors">
                          {item.result.amulet_name}
                        </h4>
                        <p className="text-[10px] text-stone-500 dark:text-stone-400 truncate">
                          {item.result.temple}
                        </p>
                      </div>
                      <div className="flex items-center justify-between text-[9px] text-stone-400 font-light mt-1">
                        <span>{new Date(item.timestamp).toLocaleDateString("th-TH", { day: "numeric", month: "short" })}</span>
                        <span className="bg-amber-500/10 text-amber-800 dark:text-amber-400 px-1.5 py-0.5 rounded font-semibold">
                          AI: {item.result.confidence}%
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

            </section>
          )}

        </main>

        {/* ================= FOOTER ================= */}
        <footer className="text-center py-6 border-t border-stone-200 dark:border-stone-800/80 text-stone-500 dark:text-stone-500 text-xs space-y-2">
          <p>© {new Date().getFullYear()} สุวรรณมงคล AI. สงวนลิขสิทธิ์</p>
          <p className="max-w-md mx-auto leading-relaxed">
            พัฒนาด้วย Next.js 14, Tailwind CSS, TypeScript และ OpenAI API
            ผลการตรวจสอบเป็นการวิเคราะห์ความน่าจะเป็นทางสถิติเพื่อเพิ่มพูนการเรียนรู้เชิงวิชาการพระเครื่องไทยเท่านั้น
          </p>
        </footer>

      </div>
    </div>
  );
}
