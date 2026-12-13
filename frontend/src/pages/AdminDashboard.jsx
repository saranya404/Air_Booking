export default function AdminDashboard() {

    const approve = async (e) => {

        try {
            const { data } = await api.post("/api/users/pending/");
            console.log(data);
        } catch (err) {
            console.log(err.response?.data);
        } 
    };

    return (
        <div>
            <h1 className="text-2xl font-semibold">
                Admin dashboard
            </h1>

            <p className="mt-2 text-slate-500">
                User, flight and booking management coming soon.
            </p>

            <button onClick={approve}>
                Click
            </button>
        </div>
    );
}