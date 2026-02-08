export const Loader = () => {
    return (
        <div className="flex flex-col items-center justify-center min-h-100 space-y-4">
            <div className="relative w-12 h-12">
                <div className="absolute inset-0 border-4 border-blue-100 rounded-full"></div>
                <div className="absolute inset-0 border-4 border-blue-600 rounded-full border-t-transparent animate-spin"></div>
            </div>
            <p className="text-slate-400 font-bold text-xs uppercase tracking-[0.2em] animate-pulse">
                Syncing Menu
            </p>
        </div>
    );
};