import Editor from "@monaco-editor/react";

import { useThemeStore } from "../managers/themeManager";

const CodeEditor = ({ code, setCode }) => {

    const { theme } = useThemeStore();

    return (

        <div className="border border-base-300
                        rounded-md overflow-hidden">

            <div className="flex items-center justify-between
                            bg-base-200 border-b border-base-300
                            px-3 py-2">

                <span className="text-xs font-medium">
                    C++ 17
                </span>

                <span className="text-xs text-base-content/50">
                    main.cpp
                </span>

            </div>

            <Editor
                height="440px"
                language="cpp"
                value={code}
                onChange={value => setCode(value ?? "")}
                theme={theme === "dark" ? "vs-dark" : "vs-light"}
                loading={
                    <span className="loading loading-spinner" />
                }
                options={{
                    fontSize: 14,
                    fontFamily: "Consolas, monospace",
                    minimap: {
                        enabled: false
                    },
                    automaticLayout: true,
                    scrollBeyondLastLine: false,
                    tabSize: 4,
                    wordWrap: "off",
                    padding: {
                        top: 12,
                        bottom: 12
                    },
                    renderLineHighlight: "line",
                    overviewRulerLanes: 0,
                    bracketPairColorization: {
                        enabled: true
                    }
                }}
            />

        </div>
    );
};

export default CodeEditor;