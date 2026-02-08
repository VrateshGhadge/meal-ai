import axios from 'axios'

const apiClient = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api",
    headers:{
        "Content-Type": "application/json",
    },
});


apiClient.interceptors.request.use(
    (config)=>{
        const token = localStorage.getItem("token");

        if(token){
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error)=>{
        return Promise.reject(error)
    }
)

apiClient.interceptors.response.use(
    (response)=>{
        return response;
    },
    (error)=>{
        if(error.response){
            const { status } = error.response;

            if(status === 401){
                localStorage.removeItem("token");

                window.location.href = "/login";

            }
            return Promise.reject(error);

        };
        return Promise.reject({
            success: "false",
            msg: "Network error. Please try again."
        });
    }
)

export default apiClient