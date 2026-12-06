import { Link } from "react-router-dom";

import {
    FileCode,
    Cpu,
    BarChart3,
    ChevronRight,
    FlaskConical,
    Timer
} from "lucide-react";

const AdminPage = () => {

    const sections = [

        {
            title: "Manage problems",
            description: "Create, edit and publish problems.",
            path: "/admin/problems",
            icon: FileCode
        },
        {
            title: "Scheduler",
            description: "Configure scheduling and monitor workers.",
            path: "/admin/scheduler",
            icon: Cpu
        },
        {
            title: "Analytics",
            description: "Compare scheduling performance.",
            path: "/admin/analytics",
            icon: BarChart3
        },
        {
            title: "Simulation lab",
            description: "Visualize FIFO and TCAS scheduling.",
            path: "/admin/scheduler/lab",
            icon: FlaskConical
        },
        {
            title: "Benchmarks",
            description: "Execute and compare real scheduling workloads.",
            path: "/admin/benchmarks",
            icon: Timer
        }
    ];

    return (

        <main className="max-w-4xl mx-auto px-4 py-8">

            <h1 className="text-2xl font-semibold mb-6">
                Administration
            </h1>

            <div className="border border-base-300
                            rounded-md divide-y divide-base-300">

                {sections.map(section => {

                    const Icon = section.icon;

                    return (

                        <Link
                            key={section.path}
                            to={section.path}
                            className="flex items-center gap-4
                                       p-5 hover:bg-base-200"
                        >

                            <Icon
                                size={23}
                                className="text-base-content/60"
                            />

                            <div className="flex-1">

                                <h2 className="font-medium">
                                    {section.title}
                                </h2>

                                <p className="text-sm
                                              text-base-content/60 mt-1">
                                    {section.description}
                                </p>

                            </div>

                            <ChevronRight size={18} />

                        </Link>
                    );
                })}

            </div>

        </main>
    );
};

export default AdminPage;