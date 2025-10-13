import { useEffect, useState } from "react";
import { pagosService } from "../services/pagosService";
import { contratosService } from "../services/contratosService";
import { estadosPagoService } from "../services/estadosPagoService";
import toast from "react-hot-toast";
import PagosPorContrato from "../components/PagosPorContrato";

export default function Pagos() {
  const [pagos, setPagos] = useState<any[]>([]);
  const [contratos, setContratos] = useState<any[]>([]);
  const [estadosPago, setEstadosPago] = useState<any[]>([]);
  const [form, setForm] = useState<any>({
    contrato_id: "",
    periodo: "",
    monto_pagado: "",
    monto_esperado:1000,
    estado_id:""
  });
  const [editId, setEditId] = useState<bigint | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
   try {
      setLoading(true);
      const [p, c, est] = await Promise.all([
        pagosService.getAll(),
        contratosService.getAll(),
        estadosPagoService.getAll(),
      ]);
      setPagos(p);
      setContratos(c);
      setEstadosPago(est);
    } catch (error) {
      toast.error("Error al cargar los datos");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
    const data = {
      ...form,
      contrato_id: BigInt(form.contrato_id),
      monto_pagado: parseFloat(form.monto_pagado),
    };

    if (editId) {
      await pagosService.update(editId, data);
       toast.success("Pago actualizado correctamente");
    } else {
      await pagosService.create(data);
      toast.success("Pago registrado correctamente");
    }

    setForm({
      contrato_id: "",
      periodo: "",
      monto_pagado: "",
      monto_esperado:1000,
      estado_id: "",
    });
    setEditId(null);
      setShowModal(false);
      loadData();
    } catch {
      toast.error("Error al guardar el pago");
    }
  };

  const handleEdit = (p: any) => {
    setForm({
      contrato_id: p.contrato_id,
      periodo: p.periodo.split("T")[0],
      monto_pagado: p.monto_pagado,
      estado_id: p.estado_id,
    });
    setEditId(p.id);
    setShowModal(true);
  };

  const handleDelete = async (id: bigint) => {
    if (confirm("¿Seguro que deseas eliminar este pago?")) {
      await pagosService.remove(id);
      setShowModal(true);
      loadData();
    }
  };

  return (
     <div className="container mx-auto py-6">
      <PagosPorContrato />
    </div>
  );
}