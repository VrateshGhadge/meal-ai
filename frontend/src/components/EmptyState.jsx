export const EmptyState = ({ title }) => {
    return (
        <div className="w-full py-12 px-6 flex flex-col items-center justify-center rounded-4xl border-2 border-dashed border-slate-200 bg-slate-50/30">
            <div className="w-12 h-12 bg-white rounded-2xl shadow-sm border border-slate-100 flex items-center justify-center mb-4">
                <span className="text-slate-300 text-xl font-black">?</span>
            </div>
            <p className="text-slate-500 font-medium tracking-tight">
                No {title.toLowerCase()} planned for today.
            </p>
        </div>
    );
};