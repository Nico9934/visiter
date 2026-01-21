"use client";

import { useState } from "react";
import Button from "@/components/Button";
import Input from "@/components/Input";
import { toast } from "react-toastify";
import usersService from "@/services/usersService";

export default function ChangePasswordModal({ onPasswordChanged }) {
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (newPassword !== confirmPassword) {
            toast.error("Las contraseñas no coinciden");
            return;
        }

        if (newPassword.length < 8) {
            toast.error("La nueva contraseña debe tener al menos 8 caracteres");
            return;
        }

        setIsLoading(true);
        try {
            await usersService.changeOwnPassword(currentPassword, newPassword);
            toast.success("Contraseña cambiada exitosamente");
            onPasswordChanged();
        } catch (error) {
            const backendMessage =
                error?.response?.data?.detail ||
                error?.response?.data?.message ||
                "Error al cambiar contraseña";
            toast.error(backendMessage);
            console.error("Error al cambiar contraseña:", error);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full">
                <div className="p-6">
                    <h2 className="text-2xl font-bold mb-2 text-red-600">
                        ⚠️ Cambio de Contraseña Requerido
                    </h2>
                    <p className="text-gray-600 mb-6">
                        Por seguridad, debes cambiar tu contraseña antes de continuar.
                    </p>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium mb-1">
                                Contraseña Actual *
                            </label>
                            <Input
                                type="password"
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                                placeholder="Ingresa tu contraseña actual"
                                required
                                disabled={isLoading}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-1">
                                Nueva Contraseña *
                            </label>
                            <Input
                                type="password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                placeholder="Mínimo 8 caracteres"
                                required
                                minLength={8}
                                disabled={isLoading}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-1">
                                Confirmar Nueva Contraseña *
                            </label>
                            <Input
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Repite la nueva contraseña"
                                required
                                minLength={8}
                                disabled={isLoading}
                            />
                        </div>

                        <div className="bg-yellow-50 border border-yellow-200 rounded p-3 text-sm text-yellow-800">
                            <strong>Nota:</strong> Esta ventana no se puede cerrar hasta que cambies tu contraseña.
                        </div>

                        <Button
                            type="submit"
                            className="w-full"
                            disabled={isLoading}
                        >
                            {isLoading ? "Cambiando..." : "Cambiar Contraseña"}
                        </Button>
                    </form>
                </div>
            </div>
        </div>
    );
}
