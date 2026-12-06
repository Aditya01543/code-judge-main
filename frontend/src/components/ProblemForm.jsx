import { useState } from "react";

const ProblemForm = ({
    problem = null,
    onSubmit,
    isSaving,
    disabled = false
}) => {

    const [formData, setFormData] = useState({

        title: problem?.title ?? "",
        description: problem?.description ?? "",
        constraints: problem?.constraints ?? "",
        inputFormat: problem?.input_format ?? "",
        outputFormat: problem?.output_format ?? "",
        difficulty: problem?.difficulty ?? "EASY",
        timeLimitMs: problem?.time_limit_ms ?? 2000,
        memoryLimitMb: problem?.memory_limit_mb ?? 256,
        tags: problem?.tags?.join(", ") ?? ""
    });

    const handleChange = e => {

        setFormData(prev => ({
            ...prev,
            [e.target.name]: e.target.value
        }));
    };

    const handleSubmit = async e => {

        e.preventDefault();

        await onSubmit({

            ...formData,

            timeLimitMs: Number(formData.timeLimitMs),
            memoryLimitMb: Number(formData.memoryLimitMb),

            tags: formData.tags
                .split(",")
                .map(tag => tag.trim())
                .filter(Boolean)
        });
    };

    return (

        <form onSubmit={handleSubmit} className="space-y-4">

            <fieldset disabled={disabled || isSaving}
                      className="space-y-4">

                <div>

                    <label className="text-sm block mb-1">
                        Title
                    </label>

                    <input
                        name="title"
                        value={formData.title}
                        onChange={handleChange}
                        className="input w-full rounded-md"
                        maxLength={200}
                        required
                    />

                </div>

                {[
                    ["description", "Description", 6],
                    ["inputFormat", "Input format", 3],
                    ["outputFormat", "Output format", 3],
                    ["constraints", "Constraints", 3]

                ].map(([name, label, rows]) => (

                    <div key={name}>

                        <label className="text-sm block mb-1">
                            {label}
                        </label>

                        <textarea
                            name={name}
                            value={formData[name]}
                            onChange={handleChange}
                            rows={rows}
                            className="textarea w-full rounded-md"
                            required={name === "description"}
                        />

                    </div>

                ))}

                <div className="grid grid-cols-1
                                sm:grid-cols-3 gap-4">

                    <div>

                        <label className="text-sm block mb-1">
                            Difficulty
                        </label>

                        <select
                            name="difficulty"
                            value={formData.difficulty}
                            onChange={handleChange}
                            className="select w-full rounded-md"
                        >
                            <option value="EASY">Easy</option>
                            <option value="MEDIUM">Medium</option>
                            <option value="HARD">Hard</option>
                        </select>

                    </div>

                    <div>

                        <label className="text-sm block mb-1">
                            Time limit (ms)
                        </label>

                        <input
                            type="number"
                            name="timeLimitMs"
                            value={formData.timeLimitMs}
                            onChange={handleChange}
                            min={100}
                            max={10000}
                            className="input w-full rounded-md"
                            required
                        />

                    </div>

                    <div>

                        <label className="text-sm block mb-1">
                            Memory limit (MB)
                        </label>

                        <input
                            type="number"
                            name="memoryLimitMb"
                            value={formData.memoryLimitMb}
                            onChange={handleChange}
                            min={16}
                            max={512}
                            className="input w-full rounded-md"
                            required
                        />

                    </div>

                </div>

                <div>

                    <label className="text-sm block mb-1">
                        Tags
                    </label>

                    <input
                        name="tags"
                        value={formData.tags}
                        onChange={handleChange}
                        placeholder="Array, Math, Sorting"
                        className="input w-full rounded-md"
                    />

                    <p className="text-xs
                                  text-base-content/60 mt-1">
                        Separate tags using commas.
                    </p>

                </div>

                <button
                    type="submit"
                    className="btn btn-neutral rounded-md"
                >

                    {isSaving
                        ? "Saving..."
                        : problem
                            ? "Save changes"
                            : "Create problem"}

                </button>

            </fieldset>

        </form>
    );
};

export default ProblemForm;