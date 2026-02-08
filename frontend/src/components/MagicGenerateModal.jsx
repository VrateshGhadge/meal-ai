import { useState } from 'react';
import { Loader } from './Loader';

const MagicGenerateModal = ({ isOpen, onClose, onGenerated }) => {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onGenerated(prompt);
      setPrompt(""); 
      onClose();
    } catch (error) {
      console.error("Failed to cook:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 duration-300 animate-in fade-in">
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-xl transition-opacity" 
        onClick={onClose}
      />
      
      {/*Modal Card */}
      <div className="relative w-full max-w-xl overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-white/50 animate-in zoom-in-95 slide-in-from-bottom-4 duration-300">
        
        {/*Ambient Background Effects */}
        <div className="absolute top-0 left-0 w-full h-32 bg-linear-to-r from-violet-50/80 to-transparent pointer-events-none" />
        <div className="absolute -top-24 -right-20 w-72 h-72 bg-purple-500/10 rounded-full blur-3xl pointer-events-none mix-blend-multiply" />
        <div className="absolute -bottom-24 -left-20 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none mix-blend-multiply" />

        <div className="relative z-10 p-8 sm:p-10">
            {/*Header */}
            <div className="mb-8 space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-100/50 border border-violet-200/50 text-violet-700 text-xs font-bold uppercase tracking-wider mb-2">
                    <span className="animate-pulse">✨</span> AI Powered Kitchen
                </div>
                <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                    What are you <span className="text-transparent bg-clip-text bg-linear-to-r from-violet-600 via-fuchsia-600 to-indigo-600">craving?</span>
                </h2>
                <p className="text-slate-500 text-lg leading-relaxed">
                    Tell us your ingredients or dietary goals. <br className="hidden sm:block"/>
                    We'll conjure a recipe in seconds.
                </p>
            </div>
            
            {loading ? (
              <div className="py-16 flex flex-col items-center justify-center text-center space-y-6">
                 <div className="relative">
                    <div className="absolute inset-0 bg-violet-500 blur-xl opacity-20 animate-pulse rounded-full"></div>
                    <div className="relative scale-150">
                        <Loader />
                    </div>
                 </div>
                 <div className="space-y-1">
                    <p className="text-slate-900 font-bold text-xl animate-pulse">Designing your dish...</p>
                    <p className="text-slate-400 text-sm">Pairing flavors & calculating macros</p>
                 </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-8">
                {/*Input Area */}
                <div className="relative group">
                    <div className="absolute -inset-0.5 bg-linear-to-r from-violet-500 to-fuchsia-500 rounded-2xl opacity-20 group-focus-within:opacity-100 transition duration-500 blur-sm"></div>
                    <div className="relative">
                        <textarea
                            className="w-full bg-white border-0 ring-1 ring-slate-200 rounded-xl p-5 h-48 
                                        focus:ring-2 focus:ring-violet-500 placeholder:text-slate-300
                                        text-slate-700 text-lg font-medium leading-relaxed resize-none
                                        shadow-sm transition-all duration-200 ease-in-out"
                            placeholder="e.g. I have 2 chicken breasts, some spinach, and heavy cream. Make me a keto-friendly dinner..."
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            required
                            autoFocus
                        />
                        {/* Corner Icon */}
                        <div className="absolute bottom-4 right-4 text-slate-300">
                             <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-sparkles"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <button 
                    type="button" 
                    onClick={onClose} 
                    className="px-6 py-3 text-slate-500 font-semibold hover:text-slate-800 hover:bg-slate-50 rounded-xl transition-all duration-200"
                  >
                    Nevermind
                  </button>
                  
                  <button 
                    type="submit" 
                    className="
                        group relative overflow-hidden
                        px-8 py-3.5 rounded-xl 
                        bg-slate-900 text-white font-bold 
                        shadow-lg shadow-violet-500/25
                        hover:shadow-violet-500/40 hover:-translate-y-0.5
                        active:scale-95 transition-all duration-200
                    "
                  >
                    <span className="absolute inset-0 w-full h-full bg-linear-to-r` from-violet-600 to-indigo-600 opacity-100 group-hover:opacity-90 transition-opacity" />
                    <span className="relative flex items-center gap-2">
                        Generate Recipe
                        <svg className="w-4 h-4 transition-transform group-hover:rotate-12" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M7.49991 0.876892C3.84222 0.876892 0.877075 3.84204 0.877075 7.49972C0.877075 11.1574 3.84222 14.1226 7.49991 14.1226C11.1576 14.1226 14.1227 11.1574 14.1227 7.49972C14.1227 3.84204 11.1576 0.876892 7.49991 0.876892ZM1.82707 7.49972C1.82707 4.36671 4.36689 1.82689 7.49991 1.82689C10.6329 1.82689 13.1727 4.36671 13.1727 7.49972C13.1727 10.6327 10.6329 13.1726 7.49991 13.1726C4.36689 13.1726 1.82707 10.6327 1.82707 7.49972ZM7.50003 5.354L10.038 7.89197L7.50003 10.4299L6.82859 9.75844L8.21933 8.3677L4.66666 8.3677L4.66666 7.4177L8.21933 7.4177L6.82859 6.02695L7.50003 5.354Z" fill="currentColor" fillRule="evenodd" clipRule="evenodd"></path></svg>
                    </span>
                  </button>
                </div>
              </form>
            )}
        </div>
      </div>
    </div>
  );
};

export default MagicGenerateModal;